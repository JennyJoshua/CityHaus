# CityHaus core schema assertions

`core_schema_assertions.sql` is executed by the PR-only local Supabase workflow after a clean migration reset.

It verifies the initial 11-table schema, forced row-level security, closed client grants, absence of premature client policies, key row-local and uniqueness constraints, timestamp maintenance, and append-only audit-log behavior.

The script runs inside the disposable PostgreSQL 17 container created by GitHub Actions. It is not a hosted database test and must not be pointed at a linked Supabase project.

This is structural/integrity evidence only. Provider ownership policies, anonymous trusted operations, administrator authorization, public listing eligibility, Storage access, and end-to-end Auth behavior remain separate later gates.
