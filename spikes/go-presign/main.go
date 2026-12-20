// Go port of POST /api/s3/presigned (app/api/s3/presigned/route.ts) and everything it reads:
// better-auth session cookie + refresh, loadSessionUser's active membership, the recording and
// attendance authorizers, S3 key builders, a SigV4 presigner and the upload token.
package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode/utf16"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"go.jetify.com/typeid"
)

const (
	maxFileSize    = 500 * 1024 * 1024
	presignTTL     = 15 * 60
	uploadTokenTTL = 24 * 60 * 60
	sessionTTL     = 7 * 24 * time.Hour // better-auth session.expiresIn
	sessionUpdate  = 24 * time.Hour     // better-auth session.updateAge
)

var (
	db     *pgxpool.Pool
	secret = []byte(os.Getenv("BETTER_AUTH_SECRET"))
	// better-auth adds __Secure- when its base URL is https.
	cookieSecure = strings.HasPrefix(os.Getenv("BETTER_AUTH_URL"), "https://")
	cookieName   = map[bool]string{true: "__Secure-", false: ""}[cookieSecure] + "better-auth.session_token"
	recordingExt = map[string]string{"audio/mpeg": "mp3", "audio/wav": "wav", "audio/wave": "wav",
		"audio/x-wav": "wav", "audio/x-m4a": "m4a", "audio/mp4": "m4a", "video/mp4": "mp4"}
	buckets = map[string][2]string{ // logical bucket -> env names of the S3 bucket and region
		"recordings":         {"S3_RECORDINGS_BUCKET", "S3_RECORDINGS_REGION"},
		"student-attendance": {"S3_STUDENT_ATTENDANCE_BUCKET", "S3_STUDENT_ATTENDANCE_REGION"},
	}
)

// httpError is UploadAuthorizationError (and 401/redirect) in one: a status and a JSON message.
type httpError struct {
	status int
	msg    string
}

func (e *httpError) Error() string      { return e.msg }
func fail(status int, msg string) error { return &httpError{status, msg} }

var forbidden = fail(403, "Forbidden")

type request struct {
	Bucket, ContentType, GroupID, SessionID string
	Size                                    int64
}

type target struct {
	key, fileName, contentType, recordingID string
	context                                 any
}

func main() {
	var err error
	if db, err = pgxpool.New(context.Background(), os.Getenv("DATABASE_URL")); err != nil {
		log.Fatal(err)
	}
	http.HandleFunc("POST /api/s3/presigned", presign)
	addr := ":" + envOr("PORT", "8081")
	log.Printf("listening on %s", addr)
	log.Fatal(http.ListenAndServe(addr, nil))
}

func presign(w http.ResponseWriter, r *http.Request) {
	resp, err := handle(w, r)
	var he *httpError
	switch {
	case err == nil:
		writeJSON(w, 200, resp)
	case errors.As(err, &he) && he.status == 307: // next/navigation redirect()
		http.Redirect(w, r, he.msg, 307)
	case errors.As(err, &he):
		writeJSON(w, he.status, map[string]string{"error": he.msg})
	default:
		log.Printf("Error generating presigned URL: %v", err)
		writeJSON(w, 500, map[string]string{"error": "Internal server error"})
	}
}

func handle(w http.ResponseWriter, r *http.Request) (any, error) {
	ctx := r.Context()
	userID, err := sessionUserID(ctx, w, r)
	if err != nil || userID == "" {
		return nil, errors.Join(err, fail(401, "Unauthorized"))
	}
	var raw any
	if err := json.NewDecoder(r.Body).Decode(&raw); err != nil {
		return nil, err // request.json() throwing is a 500 in the route too
	}
	req, ok := parseBody(raw)
	if !ok {
		return nil, fail(400, "Invalid request body")
	}
	role, identifier, err := activeMembership(ctx, userID)
	if err != nil {
		return nil, err
	}
	var t *target
	if req.Bucket == "recordings" {
		t, err = authorizeRecording(ctx, req, role, identifier)
	} else {
		t, err = authorizeAttendance(ctx, req, role, identifier)
	}
	if err != nil {
		return nil, err
	}
	s3Bucket, region := os.Getenv(buckets[req.Bucket][0]), os.Getenv(buckets[req.Bucket][1])
	if s3Bucket == "" || region == "" {
		return nil, fmt.Errorf("missing S3 env for %s", req.Bucket)
	}
	return struct {
		URL         string `json:"url"`
		Key         string `json:"key"`
		Bucket      string `json:"bucket"`
		Token       string `json:"token"`
		RecordingID string `json:"recordingId,omitempty"`
		FileName    string `json:"fileName"`
	}{presignPut(s3Bucket, region, t.key, t.contentType, req.Size), t.key, s3Bucket,
		signUploadToken(req.Bucket, t, userID), t.recordingID, t.fileName}, nil
}

// --- better-auth session (auth.api.getSession) and loadSessionUser ---------------------------

func sessionUserID(ctx context.Context, w http.ResponseWriter, r *http.Request) (string, error) {
	c, err := r.Cookie(cookieName)
	if err != nil {
		return "", nil
	}
	value := c.Value
	if strings.Contains(value, "%") { // better-call's tryDecode
		if v, err := url.PathUnescape(value); err == nil {
			value = v
		}
	}
	dot := strings.LastIndex(value, ".")
	if dot < 1 {
		return "", nil
	}
	token, sig := value[:dot], value[dot+1:]
	if len(sig) != 44 || !strings.HasSuffix(sig, "=") || !hmac.Equal([]byte(sig), []byte(hmacB64(token))) {
		return "", nil
	}
	var userID string
	var expiresAt time.Time
	err = db.QueryRow(ctx, `select s.user_id, s.expires_at from sessions s join users u on u.id = s.user_id
		where s.token = $1`, token).Scan(&userID, &expiresAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	} else if err != nil {
		return "", err
	}
	if expiresAt.Before(time.Now()) {
		expireCookie(w)
		_, err = db.Exec(ctx, `delete from sessions where token = $1`, token)
		return "", err
	}
	if !expiresAt.Add(-sessionTTL + sessionUpdate).After(time.Now()) { // refresh, as better-auth does
		tag, err := db.Exec(ctx, `update sessions set expires_at = $2, updated_at = $3 where token = $1`,
			token, time.Now().UTC().Add(sessionTTL), time.Now().UTC())
		if err != nil {
			return "", err
		} else if tag.RowsAffected() == 0 {
			expireCookie(w)
			return "", nil
		}
		setCookie(w, url.QueryEscape(value), int(sessionTTL.Seconds()))
	}
	// loadSessionUser: an archived user's sessions are all deleted.
	var exists bool
	if err := db.QueryRow(ctx, `select exists(select 1 from users where id = $1 and archived_at is null)`,
		userID).Scan(&exists); err != nil || !exists {
		if err == nil {
			_, err = db.Exec(ctx, `delete from sessions where user_id = $1`, userID)
		}
		return "", err
	}
	return userID, nil
}

func hmacB64(value string) string {
	m := hmac.New(sha256.New, secret)
	m.Write([]byte(value))
	return base64.StdEncoding.EncodeToString(m.Sum(nil))
}

func setCookie(w http.ResponseWriter, value string, maxAge int) {
	secure := map[bool]string{true: "; Secure", false: ""}[cookieSecure]
	w.Header().Add("Set-Cookie", fmt.Sprintf("%s=%s; Max-Age=%d; Path=/; HttpOnly; SameSite=Lax%s",
		cookieName, value, maxAge, secure))
}

func expireCookie(w http.ResponseWriter) { setCookie(w, "", 0) }

// activeMembership is loadSessionUser's activeMembership: the newest membership whose
// implementer runs a hub in the active project and whose profile is not dropped out or archived.
// No membership signs the user out (getCurrentUserSession), which the route passes on as a redirect.
func activeMembership(ctx context.Context, userID string) (role string, identifier *string, err error) {
	err = db.QueryRow(ctx, `
		with u as (select coalesce(active_project_id, (select id from projects
			order by is_default desc nulls last, created_at desc limit 1)) as project_id
			from users where id = $1)
		select m.role::text, m.identifier from implementer_members m, u
		where m.user_id = $1
		  and exists (select 1 from hubs h where h.implementer_id = m.implementer_id and h.project_id = u.project_id)
		  and not (m.role = 'FELLOW' and exists (select 1 from fellows f where f.id = m.identifier
		      and (f.dropped_out or f.archived_at is not null)))
		  and not (m.role = 'SUPERVISOR' and exists (select 1 from supervisors s where s.id = m.identifier
		      and (s.dropped_out or s.archived_at is not null)))
		  and not (m.role = 'TEACHER' and exists (select 1 from teachers t join schools sc on sc.id = t.school_id
		      where t.id = m.identifier and (t.archived_at is not null or sc.archived_at is not null or sc.dropped_out)))
		order by m.updated_at desc nulls last limit 1`, userID).Scan(&role, &identifier)
	if errors.Is(err, pgx.ErrNoRows) {
		if _, err = db.Exec(ctx, `delete from sessions where user_id = $1`, userID); err != nil {
			return "", nil, err
		}
		return "", nil, fail(307, "/login?error="+url.PathEscape("No active membership for this account"))
	}
	return role, identifier, err
}

// --- body validation: S3ApiRequestSchema.omit({ uploaderId: true }) ---------------------------

func parseBody(raw any) (req request, ok bool) {
	m, _ := raw.(map[string]any)
	str := func(k string, max int) string {
		s, _ := m[k].(string)
		if n := len(utf16.Encode([]rune(s))); n == 0 || n > max {
			ok = false
		}
		return s
	}
	ok = m != nil
	req.Bucket, req.ContentType = str("bucket", math.MaxInt), str("contentType", 255)
	req.GroupID, req.SessionID = str("groupId", math.MaxInt), str("sessionId", math.MaxInt)
	size, isNum := m["size"].(float64)
	ok = ok && isNum && size > 0 && size == math.Trunc(size) && size <= 1<<53-1 && buckets[req.Bucket][0] != ""
	req.Size = int64(size)
	return req, ok
}

// --- authorizers (lib/s3/auth/*) --------------------------------------------------------------

func normalizeContentType(ct string) string {
	return strings.TrimSpace(strings.SplitN(strings.ToLower(ct), ";", 2)[0])
}

func authorizeAttendance(ctx context.Context, req request, role string, identifier *string) (*target, error) {
	if role != "FELLOW" || identifier == nil {
		return nil, forbidden
	}
	var fellowID string
	var fellowName *string
	if err := one(db.QueryRow(ctx, `select id, fellow_name from fellows where id = $1`, *identifier).
		Scan(&fellowID, &fellowName)); err != nil {
		return nil, err
	}
	if normalizeContentType(req.ContentType) != "application/pdf" {
		return nil, fail(400, "Unsupported content type")
	}
	if req.Size > maxFileSize {
		return nil, fail(400, "File too large")
	}
	var groupID, groupName, schoolID, schoolName, sessionID string
	var sessionType *string
	var sessionDate time.Time
	if err := one(db.QueryRow(ctx, `select g.id, g.group_name, g.school_id, sc.school_name
		from intervention_groups g join schools sc on sc.id = g.school_id
		where g.id = $1 and g.leader_id = $2`, req.GroupID, fellowID).
		Scan(&groupID, &groupName, &schoolID, &schoolName)); err != nil {
		return nil, err
	}
	if err := one(db.QueryRow(ctx, `select id, session_type, session_date from intervention_sessions
		where id = $1 and school_id = $2 and occurred`, req.SessionID, schoolID).
		Scan(&sessionID, &sessionType, &sessionDate)); err != nil {
		return nil, err
	}
	fellow := or(fellowName, "unknown")
	fileName := joinNonEmpty("_", sanitize(or(sessionType, "session")),
		strings.ReplaceAll(sessionDate.UTC().Format("2006-01-02"), "-", "_"), sanitize(orS(groupName, "unknown-group")), sanitize(fellow))
	y, mo := yearMonth()
	key := storageKey(fileName+".pdf", "student-attendance", y, mo, orS(schoolName, "unknown-school"),
		fellow, orS(groupName, "unknown-group"))
	return &target{key: key, fileName: fileName, contentType: "application/pdf", context: struct {
		GroupID   string `json:"groupId"`
		SessionID string `json:"sessionId"`
		FellowID  string `json:"fellowId"`
	}{groupID, sessionID, fellowID}}, nil
}

func authorizeRecording(ctx context.Context, req request, role string, identifier *string) (*target, error) {
	if role != "SUPERVISOR" || identifier == nil {
		return nil, forbidden
	}
	var supervisorID string
	if err := one(db.QueryRow(ctx, `select id from supervisors where id = $1`, *identifier).Scan(&supervisorID)); err != nil {
		return nil, err
	}
	contentType := normalizeContentType(req.ContentType)
	ext, okType := recordingExt[contentType]
	if !okType {
		return nil, fail(400, "Unsupported content type")
	}
	if req.Size > maxFileSize {
		return nil, fail(400, "File too large")
	}
	var groupID, groupName, schoolID, schoolName, fellowID string
	var fellowName, sessionType *string
	var sessionID string
	if err := one(db.QueryRow(ctx, `select g.id, g.group_name, g.school_id, sc.school_name, l.id, l.fellow_name
		from intervention_groups g join schools sc on sc.id = g.school_id join fellows l on l.id = g.leader_id
		where g.id = $1 and g.leader_id in (
			select f.id from fellows f join supervisors s on s.id = f.supervisor_id and s.hub_id = f.hub_id
			where f.supervisor_id = $2 and (f.dropped_out = false or f.dropped_out is null))`,
		req.GroupID, supervisorID).Scan(&groupID, &groupName, &schoolID, &schoolName, &fellowID, &fellowName)); err != nil {
		return nil, err
	}
	if err := one(db.QueryRow(ctx, `select id, session_type from intervention_sessions
		where id = $1 and school_id = $2 and occurred`, req.SessionID, schoolID).Scan(&sessionID, &sessionType)); err != nil {
		return nil, err
	}
	var exists bool
	if err := db.QueryRow(ctx, `select exists(select 1 from session_recordings where fellow_id = $1
		and school_id = $2 and group_id = $3 and intervention_session_id = $4)`,
		fellowID, schoolID, groupID, sessionID).Scan(&exists); err != nil {
		return nil, err
	} else if exists {
		return nil, fail(409, "A recording already exists for this session")
	}
	recordingID := objectID("rec")
	st := or(sessionType, "session")
	fileName := sanitize(st) + "_" + recordingID + "." + ext
	y, mo := yearMonth()
	key := storageKey(st+"_"+recordingID+"."+ext, "recordings", y, mo, orS(schoolName, "unknown-school"),
		or(fellowName, "unknown"), orS(groupName, "unknown-group"))
	return &target{key: key, fileName: fileName, contentType: contentType, recordingID: recordingID, context: struct {
		RecordingID string `json:"recordingId"`
		FellowID    string `json:"fellowId"`
		GroupID     string `json:"groupId"`
		SessionID   string `json:"sessionId"`
		SchoolID    string `json:"schoolId"`
		FileName    string `json:"fileName"`
	}{recordingID, fellowID, groupID, sessionID, schoolID, fileName}}, nil
}

// one turns "no row" into the 403 every authorizer lookup answers with.
func one(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return forbidden
	}
	return err
}

// --- S3 keys (key-builders, build-storage-key, sanitize-s3-key) -------------------------------

var (
	jsSpace    = regexp.MustCompile(`[\s\v\p{Z}\x{FEFF}]+`)
	notKeyChar = regexp.MustCompile(`[^a-z0-9_-]`)
	underscore = regexp.MustCompile(`_+`)
	extension  = regexp.MustCompile(`\.[^/.]+$`)
)

func sanitize(s string) string {
	s = underscore.ReplaceAllString(notKeyChar.ReplaceAllString(jsSpace.ReplaceAllString(strings.ToLower(s), "_"), ""), "_")
	s = strings.TrimSuffix(strings.TrimPrefix(s, "_"), "_")
	return s[:min(len(s), 50)]
}

func storageKey(fileName string, segments ...string) string {
	base, ext := fileName, ""
	if extension.MatchString(fileName) {
		ext = sanitize(fileName[strings.LastIndex(fileName, ".")+1:])
		base = extension.ReplaceAllString(fileName, "")
	}
	id := objectID("key")
	suffix := sanitize(id[strings.LastIndex(id, "_")+1:])
	name := sanitize(base) + "_" + suffix[max(0, len(suffix)-10):]
	if ext != "" {
		name += "." + ext
	}
	var parts []string
	for _, s := range segments {
		parts = append(parts, sanitize(s))
	}
	return joinNonEmpty("/", append(parts, name)...)
}

// yearMonth is the server's local year and month, as new Date().getFullYear() / getMonth() give.
func yearMonth() (string, string) {
	now := time.Now()
	return now.Format("2006"), now.Format("01")
}

func objectID(prefix string) string {
	id, err := typeid.WithPrefix(prefix)
	if err != nil {
		panic(err)
	}
	return id.String()
}

// --- presigned PUT (SigV4 query signing, as @aws-sdk/s3-request-presigner signs it) ------------

var clock = time.Now // tests pin it

func presignPut(bucket, region, key, contentType string, size int64) string {
	now := clock().UTC()
	date, stamp := now.Format("20060102"), now.Format("20060102T150405Z")
	scheme, host, path := "https", bucket+".s3."+region+".amazonaws.com", "/"+key
	if ep := os.Getenv("AWS_ENDPOINT_URL_S3"); ep != "" { // path-style against a local S3
		u, _ := url.Parse(ep)
		scheme, host, path = u.Scheme, u.Host, "/"+bucket+"/"+key
	}
	scope := date + "/" + region + "/s3/aws4_request"
	q := url.Values{"X-Amz-Algorithm": {"AWS4-HMAC-SHA256"}, "X-Amz-Content-Sha256": {"UNSIGNED-PAYLOAD"},
		"X-Amz-Credential": {os.Getenv("S3_UPLOAD_KEY") + "/" + scope}, "X-Amz-Date": {stamp},
		"X-Amz-Expires": {fmt.Sprint(presignTTL)}, "X-Amz-SignedHeaders": {"content-length;content-type;host;if-none-match"},
		"x-id": {"PutObject"}}
	// Keys are sanitized to [a-z0-9_./-], so the path needs no URI encoding.
	canonical := strings.Join([]string{"PUT", path, strings.ReplaceAll(q.Encode(), "+", "%20"),
		fmt.Sprintf("content-length:%d\ncontent-type:%s\nhost:%s\nif-none-match:*\n", size, contentType, host),
		q.Get("X-Amz-SignedHeaders"), "UNSIGNED-PAYLOAD"}, "\n")
	sum := sha256.Sum256([]byte(canonical))
	toSign := "AWS4-HMAC-SHA256\n" + stamp + "\n" + scope + "\n" + hex.EncodeToString(sum[:])
	k := []byte("AWS4" + os.Getenv("S3_UPLOAD_SECRET"))
	for _, part := range []string{date, region, "s3", "aws4_request", toSign} {
		k = hmacSum(k, part)
	}
	q.Set("X-Amz-Signature", hex.EncodeToString(k))
	return scheme + "://" + host + path + "?" + q.Encode()
}

func hmacSum(key []byte, data string) []byte {
	m := hmac.New(sha256.New, key)
	m.Write([]byte(data))
	return m.Sum(nil)
}

// --- upload token (lib/s3/utils/upload-token.ts), byte-compatible with signUploadToken ---------

func signUploadToken(bucket string, t *target, uploaderID string) string {
	payload := base64.RawURLEncoding.EncodeToString(marshal(struct {
		Bucket      string `json:"bucket"`
		Key         string `json:"key"`
		UploaderID  string `json:"uploaderId"`
		ContentType string `json:"contentType"`
		FileName    string `json:"fileName"`
		Context     any    `json:"context"`
		Exp         int64  `json:"exp"`
	}{bucket, t.key, uploaderID, t.contentType, t.fileName, t.context, time.Now().Unix() + uploadTokenTTL}))
	return payload + "." + base64.RawURLEncoding.EncodeToString(hmacSum(secret, payload))
}

// --- small helpers ---------------------------------------------------------------------------

// marshal is JSON.stringify: no HTML escaping, no trailing newline.
func marshal(v any) []byte {
	var b strings.Builder
	enc := json.NewEncoder(&b)
	enc.SetEscapeHTML(false)
	_ = enc.Encode(v)
	return []byte(strings.TrimSuffix(b.String(), "\n"))
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	w.Write(marshal(v))
}

// or is `s?.trim() || fallback`.
func or(s *string, fallback string) string {
	if s == nil {
		return fallback
	}
	return orS(*s, fallback)
}

func orS(s, fallback string) string {
	if t := strings.TrimSpace(s); t != "" {
		return t
	}
	return fallback
}

func joinNonEmpty(sep string, parts ...string) string {
	var out []string
	for _, p := range parts {
		if p != "" {
			out = append(out, p)
		}
	}
	return strings.Join(out, sep)
}

func envOr(k, fallback string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return fallback
}
