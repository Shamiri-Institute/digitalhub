# Go spike: `POST /api/s3/presigned`

A Go port of `app/api/s3/presigned/route.ts` and everything it reads: the better-auth session
cookie and refresh, the active membership, the recording and attendance authorizers, the S3 key
builders, a SigV4 presigner and the upload token. It is a measurement, not a migration: it
answers how much code and speed a Go backend would buy.

Run it against the unchanged Playwright spec (Postgres, SeaweedFS and a seeded database as for
`pnpm run test`):

```sh
spikes/go-presign/run.sh &   # builds, then serves on :8081
PORT=8081 pnpm exec dotenv -c development -- playwright test tests/e2e/s3-presign-auth.spec.ts --no-deps
```

Playwright reuses the server already on `PORT`, so the spec talks to Go instead of the app.

Results (2026-12): 27/27 tests pass in about 5s. 455 lines of Go (without blanks and
comments) replace about 1,050 lines of TypeScript. Rebuilds take about 1s and the server starts
in about 30ms. Presigned URLs match the AWS SDK's byte for byte, and the app verifies the Go
upload tokens.
