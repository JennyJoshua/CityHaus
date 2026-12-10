# Setup, conventions and validation

## Migration conventions

- Location: `supabase/migrations/`; one forward-only SQL file per change.
- Name: `YYYYMMDDHHMMSS_short_snake_case.sql` (14-digit UTC timestamp, unique, lowercase). Enforced by M01.
- Never edit a migration after it is merged; add a new one.
- Every new table: enable RLS, revoke default API-role grants, then add explicit minimal grants and policies (`TO anon` / `TO authenticated`; UPDATE with USING and WITH CHECK).
- No data seeding in migrations; `supabase/seed.sql` is empty.
- Suggested ordering (confirm after the spec): extensions/helpers → lookup tables → profiles → providers → properties and children → enquiries/verification/reports/audit → policies and grants → storage.

## Layout added by Claude's package

```
supabase/config.toml
supabase/migrations/       (empty, .gitkeep only)
supabase/seed.sql          (empty)
supabase/.gitignore
supabase/tests/            (bootstrap, helpers, guardrails, runners)
docs/phase1/               (assessment, register, matrix, tests, setup)
```

## What you can run now (plain local PostgreSQL ≥ 15, disposable server only)

```bash
export PGHOST=localhost PGUSER=postgres
bash supabase/tests/run-selftests.sh
bash supabase/tests/run-guardrails.sh
```

The runners create throw-away databases and cluster-wide test roles. Never point them at a hosted project. With zero migrations, `run-guardrails.sh` reports that its checks were vacuous.

## When Docker is available (preferred, not yet run)

```bash
npx supabase start
npx supabase db reset
npx supabase test db
```

`supabase link`, `db push` and any hosted-project command are out of scope for Phase 1.

## Completed vs pending

Completed: structure, conventions, assessment, decision register, matrix template, requirements, guardrails, harness, runners. Pending/blocked: migrations, policies, grants, storage, behavioural tests, admin tests.


## Owner-approved specification and implementation gate — 10 December 2026

The retained Database and Backend Specification v1.0 reconstruction is now owner-approved at the policy/schema-baseline level (Batches 1–13). The original lost document remains unrecovered. Migration implementation is still not authorized.

The proposed PostgreSQL 17 local configuration has not been validated in the recorded environment: tests ran on PostgreSQL 16.15, Docker was unavailable, and no Supabase local stack was started. Do not claim local Supabase compatibility or clean migration application until a supported local environment is available and the actual migrations are tested.

Before implementation, prepare exact SQL definitions and CityHaus-specific test cases from the approved specification. Obtain separate owner authorization. Never point the disposable test runners at a hosted database. Hosted migrations and production deployment require separate explicit approval and backup/rollback review.
