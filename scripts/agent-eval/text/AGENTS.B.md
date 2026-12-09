# AGENTS.md

`CLAUDE.md` imports this file; edit this one. It holds only what no check can catch: lints (`.oxlintrc.json`, `lint/`), `scripts/ci/check-repo.ts` and `pnpm run db:check` carry the rest, and their messages say what to do instead.

The Shamiri Digital Hub runs the Shamiri Institute's programs, clinical screening, fellow supervision and administration across hubs and schools. Each role has a dashboard under `app/(platform)/`; roles are `ImplementerRole` in `db/enums.ts`.

## Done means

`pnpm run typecheck`, `pnpm run stylecheck` and the tests that cover the change pass. Use pnpm only.

## UI

- Build from `components/ui` (shadcn on Base UI; compose a part through its `render` prop) and `components/common`. Extend an existing component through props or composition before writing a new one.
- Forms use React Hook Form with Zod. A dialog's form lives in a component inside `DialogContent`, so each open starts from the row's values; a multi-step dialog keeps its steps as state in one `Dialog` (`components/common/fellow/fellow-dropout-form.tsx`).

## Data

Native Drizzle 0.45: `db.query.<table>.findMany({ with })` for reads that load relations, the core builder for aggregates and writes, `db.execute(sql`…`)` only where the builder cannot express the query. Ask before adding a wrapper.

- A `findMany` whose consumer takes the first row, dedupes by key or renders in received order needs an explicit `orderBy`.
- A to-one relation with a heavy subtree under every row is recomputed per row: load the subtree once and attach it in JS.
- In `sql` templates a JavaScript array expands to `$1, $2, ...`: use `inArray(sql.raw("col"), ids)` or `sql.param(ids)`, and guard empty lists.
- `update` and `delete` match zero rows silently: check `.returning()` and throw where the caller expects not-found.
- Export each query's result type beside it (`export type X = Awaited<ReturnType<typeof fn>>`).
- Schema changes: edit `db/schema.ts`, `pnpm run db:generate` and read the SQL (a data migration is `pnpm exec drizzle-kit generate --custom --name <what>`), `pnpm run db:migrate`, prove it with `pnpm run db:reset`, then `pnpm run db:check`. A migration generated before one already on `dev` is regenerated after merging `dev`. Update `db/seed/` if the seed needs it.

## Auth

Pages get the user from the role helpers in `app/auth.ts`; server actions authorize with `requireAuthRole` and `requireHubRole` from `lib/auth/`. Every export of a `"use server"` file is a public POST endpoint: take the scope (hub, fellow, implementer) from the session, never from the arguments.

## Testing

- `pnpm run test` (Playwright on `next dev`), `pnpm run test:prod` (as CI), `pnpm run test:unit` (Vitest).
- Test through real dependencies (the local Postgres; SeaweedFS for S3 via `scripts/local-s3.sh`). Leave out a test that would need a mocked module, env, SDK client or network call.
- E2E specs sign in with `signInAs` / `signInWithEmail` (`tests/helpers.ts`), create the rows they change and remove them, and assert through the UI after a reload. Read the database only for what no page shows, with a comment saying so.
- Vitest runs every file in one process in random order: a file deletes the rows it inserted and restores the rows it changed (in `afterEach` when its tests share rows). A failure only some orders show is a leak: rerun with the printed seed (`--sequence.seed=<seed>`) and fix the file that leaks.

## Code style

- Names say what a value holds and whose it is: `coordinatorHubId`, `callerMayChangeStudent`, not `hubId`, `row` or `allowed`.
- Comments are for very non-obvious code and for domain context the code cannot state.
- Conventional Commits; the message explains why.
