package main

import (
	"testing"
	"time"
)

// The same inputs signed by @aws-sdk/s3-request-presigner 3.x with the options s3.service.ts uses.
func TestPresignMatchesAwsSdkJs(t *testing.T) {
	t.Setenv("AWS_ENDPOINT_URL_S3", "http://localhost:8333")
	t.Setenv("S3_UPLOAD_KEY", "GKdeadbeefdeadbeefdeadbeef")
	t.Setenv("S3_UPLOAD_SECRET", "0000000000000000000000000000000000000000000000000000000000000001")
	clock = func() time.Time { return time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC) }
	got := presignPut("recordings", "af-south-1", "recordings/2026/12/kenya_high/pre_rec_01kx.mp3", "audio/mpeg", 1024)
	want := "http://localhost:8333/recordings/recordings/2026/12/kenya_high/pre_rec_01kx.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Credential=GKdeadbeefdeadbeefdeadbeef%2F20261220%2Faf-south-1%2Fs3%2Faws4_request&X-Amz-Date=20261220T100000Z&X-Amz-Expires=900&X-Amz-Signature=0a69c1610bb0a433c69d5a4e0a40ad9a05f688ff9f992fffba604ca7c16dffa3&X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost%3Bif-none-match&x-id=PutObject"
	if got != want {
		t.Fatalf("got  %s\nwant %s", got, want)
	}
}

func TestSanitize(t *testing.T) {
	for in, want := range map[string]string{
		"  Kenya High School ": "kenya_high_school",
		"Pre\u00a0Session!!":   "pre_session",
		"__a--b__":             "a--b",
		"Ünïcode Name":         "ncode_name",
	} {
		if got := sanitize(in); got != want {
			t.Errorf("sanitize(%q) = %q, want %q", in, got, want)
		}
	}
}
