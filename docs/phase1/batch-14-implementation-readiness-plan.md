# CityHaus Batch 14 — Implementation Readiness and Migration Engineering Plan

**Status:** Engineering plan; documentation-only  
**Date:** 10 December 2026  
**Baseline:** Owner-approved Phase 1 specification reconstruction and Batches 1–13  
**Branch:** `docs/batch-14-implementation-readiness`  
**Related:** Issue #1; draft PR #2  
**Core-table limit:** Exactly 11; no expansion approved

## 1. Purpose and authority

Batch 14 converts the owner-approved product, schema and security decisions into an ordered, reviewable engineering plan. It defines the implementation boundary, proposed migration sequence, access-control design, trusted-operation contracts, test evidence and release gates.

This document is not SQL implementation and does not authorize implementation. The current branch contains documentation only. No migration, policy, grant, bucket, function, Auth setting, hosted resource, deployment, paid service or destructive operation is created or changed by this batch.

The consolidated v1.0 specification is a reconstruction because the original approved source was not recovered. The reconstruction plus the explicit Batch 11–13 approval records are the governing baseline. Where an older preparation document conflicts with a later approved decision, the later approved decision controls.

## 2. Readiness decision

**Decision: ready to request a separate implementation authorization after the engineering checklist below is reviewed; not ready for hosted execution or production.**

The product-policy baseline is sufficiently defined to plan the database implementation. A few engineering details must be resolved in code review and tests without changing approved product behavior. The following remain external evidence or release gates and must not be guessed:

- Confirm the NSO PNG administrative dataset's currency, coverage, identifiers and reuse terms before importing it. If unsuitable, use a small provenance-recorded admin-curated directory.
- Do not invent retention periods. Obtain qualified PNG legal/privacy review and approve a category-specific schedule before commercial launch or automated deletion jobs.
- Validate local Supabase/PostgreSQL 17 compatibility. The recorded preparation tests used PostgreSQL 16.15; Docker and the Supabase local stack were not available then.
- Select and verify an email/SMTP delivery arrangement, ownership, deliverability and cost before relying on confirmation or recovery flows. No paid service is approved.
- Verify the chosen Supabase Auth MFA assurance and session-revocation behavior in a disposable local/test environment.
- Resolve licensing clearance for inherited application code/assets before commercial launch.
- Select and document the exact trusted runtime deployment and secret-management boundary before any hosted setup. No runtime vendor or paid plan is presumed.

## 3. Frozen product and data invariants

Implementation must preserve all of the following:

1. National Papua New Guinea accommodation marketplace; direct enquiry model.
2. Public browsing without guest/buyer accounts; only individual and business providers register.
3. Phase 1 currency PGK; no integrated payments, deposits, commissions or booking guarantees.
4. Exactly these 11 core tables:
   - `profiles`
   - `provider_profiles`
   - `locations`
   - `properties`
   - `property_images`
   - `amenities`
   - `property_amenities`
   - `reservation_requests`
   - `verification_records`
   - `reports`
   - `admin_audit_logs`
5. Province → District → Local-Level Government → Ward hierarchy; optional locality label remains separate. Coordinates are optional.
6. The ten approved accommodation categories and six approved pricing bases remain controlled values.
7. A property is public only if moderation is approved, publication is active, provider account is active, authoritative provider verification is verified, and no administrative hold applies.
8. Provider contact channels are independently opt-in and revocable. Private account/contact data, legal identity, guest data, reports, evidence and reviewer notes are never part of public projections.
9. Only the explicit non-material property edit allowlist bypasses re-review: availability notes, check-in/check-out instructions and operational contact instructions. All other fields default to material; material changes hide the listing pending review.
10. A pending re-verification submission does not automatically revoke a still-valid verified outcome. A trusted administrator may explicitly suspend eligibility.
11. Anonymous enquiry/report submission and guest-token issuance use a trusted server-side boundary. No direct anonymous core-table writes.
12. Guest tokens are high entropy, returned once, stored only as a cryptographic verifier/hash, expiring and revocable, and never logged.
13. Provider enquiry recipient is derived from the property's owner at submission time and retained; ownership transfer is not a Phase 1 workflow.
14. One current provider response is retained on the enquiry row; no response-history table.
15. Admin authority is server-managed, never user-editable metadata. Every privileged action re-checks authorization and MFA assurance server-side and is audited.
16. Verification evidence is private; property listing images are public only when the listing is eligible.
17. Deletion of sensitive/history-bearing records is restrictive by default. Account closure is a controlled state/data-minimization workflow, not cascading deletion.
18. No arbitrary retention period, invented location record, unreviewed amenity import, service key in client code, or hosted environment assumption.

## 4. Proposed migration sequence

Migrations are to be forward-only, timestamped `YYYYMMDDHHMMSS_short_snake_case.sql`, with unique UTC timestamps. Each migration must be independently reviewable and safe to apply to a clean disposable database. The following is a sequence plan, not a set of files.

| Order | Proposed migration | Scope and exit condition |
|---|---|---|
| 00 | `extensions_and_private_schemas` | Confirm required built-in extensions only; create narrowly scoped non-exposed schema(s) for private authorization helpers where appropriate. No unnecessary extension/PostGIS. |
| 01 | `shared_helpers_and_updated_at` | Create minimal timestamp/validation helpers and updated-at triggers. Fixed safe search paths; no client-executable privileged helper. |
| 02 | `profiles_and_provider_profiles` | Create Auth-linked profile and one-to-one provider profile; account/provider types and lifecycle constraints; private/public separation; immutable provider type except trusted audited process. |
| 03 | `locations_and_amenities` | Create controlled location hierarchy and amenity catalogue. No seed records until sources/catalogue have been reviewed. Validate parent-level hierarchy through a trusted import/maintenance operation or trigger. |
| 04 | `properties_and_property_amenities` | Create property core, PGK pricing, approved categories/bases, moderation/publication states, optional coordinates, ownership constraints and junction table. |
| 05 | `property_images` | Create image metadata, unique storage path, display ordering and one-primary-image constraint. Enforce aggregate count and content limits at trusted upload boundary. |
| 06 | `verification_records` | Create successive verification submissions and bounded evidence-object references; enforce at most one active pending/action-required submission per provider. Define authoritative verified outcome deterministically. |
| 07 | `reservation_requests` | Create enquiry record with immutable property/recipient association, one current response, controlled status transitions, token verifier/expiry/revocation fields. |
| 08 | `reports_and_admin_audit_logs` | Create exactly-one-target report constraint and protected append-only audit records. |
| 09 | `public_projection_interfaces` | Create narrow `security_invoker = true` public views or equivalent explicit read interfaces. Public eligibility predicate must be centralized and tested; no `SELECT *`. |
| 10 | `table_grants_and_rls` | Enable and, where compatible with trusted operations, force RLS on every exposed application table. Revoke broad/default grants; add explicit minimal grants and policies by role. |
| 11 | `storage_policies_and_path_guards` | Configure separate public listing-image and private verification-evidence buckets/policies only after local Storage tests and exact path conventions are reviewed. |
| 12 | `trusted_operation_contracts` | Add only the database-side helpers needed by reviewed trusted server operations. Edge Function/runtime code is a separate implementation deliverable and must not expose service-role credentials. |
| 13 | `integrity_hardening_and_indexes` | Add final query-path indexes, composite ownership constraints, append-only enforcement and any reviewed cross-row integrity guards after actual query plans/tests. |

A migration may be split further if it improves isolation or rollback diagnosis. Do not combine unrelated access-control changes into a large opaque migration. Never edit a migration after it has been merged; use a new forward migration.

### 4.1 Field and constraint engineering checklist

Before writing each table migration, verify the exact columns against the consolidated specification and Batch 12 technical matrix. The following are engineering defaults, not permission to introduce new product fields:

- UUID primary keys; `gen_random_uuid()` for generated IDs; `profiles.id` references `auth.users.id` with restrictive deletion.
- `timestamptz NOT NULL DEFAULT now()` for UTC timestamps; trusted updated-at trigger for mutable records.
- `text` plus named CHECK constraints for controlled states; avoid PostgreSQL enum churn.
- PGK-only monetary values using exact `numeric(12,2)`, not floating point; approved pricing-basis checks.
- Nullable paired latitude/longitude with range checks; no PostGIS dependency.
- Explicit foreign keys and explicit `ON DELETE RESTRICT ON UPDATE RESTRICT` unless a reviewed exception is documented.
- Unique constraints for one provider profile per profile, stable amenity slugs, image storage paths, enquiry token verifier, and one primary image per property.
- Composite property/owner reference for enquiries so the recipient cannot mismatch the property owner at submission.
- Reports must target exactly one of property or provider.
- Verification evidence references must be bounded and validated; document bytes and extracted sensitive contents do not belong in JSONB.
- Audit context must exclude secrets, tokens, guest contact, reporter identity and document contents.
- Text length, guest-count, capacity and image/document limits must be enforced at the trusted boundary and, where row-local, with database constraints. Do not invent category-specific capacity rules.

Before the migration PR is marked ready, every column needs a documented decision for type, nullability, default, constraint, ownership, mutability, privacy classification, FK delete action and index justification.

## 5. Access-control design matrix

This matrix is the target behavior. It is not SQL and does not grant access by itself. All exposed tables must have RLS and explicit least-privilege grants. Public access should normally use narrow read interfaces, not direct table grants.

| Resource | Anonymous visitor | Provider A / B | Administrator |
|---|---|---|---|
| Public listing/provider projections | Read only eligible listings and allowlisted provider fields | Same public projection; own permitted private provider workspace separately | Read and moderate through trusted operations |
| `profiles` | No access | Own permitted fields only; no admin/role or protected lifecycle mutation | Private access only through privileged, audited operations |
| `provider_profiles` | No direct table access; public projection only | Own profile; cannot change provider type, verification or trusted fields | Review/manage through trusted operations |
| `locations`, `amenities` | Read active approved lookup values only | Read active values; cannot create/update catalogue | Admin-only maintenance through trusted operation |
| `properties` | Public projection only | Own properties; cannot change owner, moderation, verification or trusted fields; material edits trigger hide/re-review | Moderation and holds through trusted operation |
| `property_images` | Read public objects only for eligible properties | Manage own listing images via validated upload path; approved image-set changes trigger review | Audited moderation/removal |
| `property_amenities` | Public-property values only | Manage own property's selection of active amenities | Catalogue and exceptional corrections via trusted operation |
| `reservation_requests` | No direct table access; trusted submission and token-authenticated read-back only | Read enquiries for owned property; permitted response/status transitions only | Audited abuse/admin intervention |
| `verification_records` | No access | Submit evidence and see narrowly scoped status/feedback; no reviewer notes or authoritative outcome writes | Private evidence/review through trusted operation |
| `reports` | Trusted submission only; no direct read-back | No reporter identity/contact access; no access to other providers' reports | Private review and resolution through trusted operation |
| `admin_audit_logs` | No access | No access | Read only to authorized administrators; append through trusted action; no ordinary UPDATE/DELETE |
| Private verification objects | No access | Own submission objects only through short-lived authorized access if policy permits | Authorized reviewers only; no public URLs |

### 5.1 Non-negotiable RLS/grant rules

- Revoke default/public privileges before granting anything. No broad `GRANT ALL` to `anon` or `authenticated`.
- Explicit policy roles only (`anon`, `authenticated`); no accidental `PUBLIC` policy.
- Every UPDATE policy includes both `USING` and `WITH CHECK`.
- Provider ownership is derived from `auth.uid()` through trusted relationships, never a client-supplied owner ID.
- Provider A must not read or mutate Provider B's private rows or objects.
- Provider cannot write moderation status, verification outcome, admin authorization, reviewer fields, immutable enquiry fields, or audit data.
- No anonymous direct INSERT/UPDATE/DELETE on core tables. Trusted endpoints validate and perform writes.
- Do not use `user_metadata` / `raw_user_meta_data` for authorization.
- Views use `security_invoker = true` where applicable and expose explicit columns only.
- No anon-executable RPC except an explicitly reviewed public-safe operation; anonymous submission is expected to be an Edge Function or equivalent trusted boundary, not an unrestricted database RPC.
- Avoid SECURITY DEFINER. Any exception requires a written threat review, fixed safe search path, caller validation, minimal EXECUTE grants and dedicated negative tests.
- No service-role key, bootstrap secret or other secret in app code, browser bundle, repository, logs or public configuration.

## 6. Trusted operation contracts

The following contracts define required behavior, not implementation code. Each operation must validate input, enforce authorization at execution time, use transactions for coupled data/audit changes where possible, return only necessary fields and emit privacy-safe operational telemetry.

### 6.1 Anonymous enquiry submission

**Boundary:** Supabase Edge Function or equivalent server-side endpoint. Never a direct anonymous table INSERT.

1. Validate request schema, text lengths, date range, guest count, contact presence and request size.
2. Apply rate limiting and abuse controls (honeypot/bot signal, per-IP/network controls where legally and operationally appropriate, duplicate throttling). Do not log raw IP/contact/token unnecessarily.
3. Re-read the target property and confirm current public eligibility.
4. Derive provider recipient from the property's current owner on the server; never accept recipient ID from the client.
5. Generate a cryptographically secure high-entropy guest token; store only a one-way verifier/hash; return raw token once.
6. Insert enquiry with immutable property/recipient association, expiry and initial status in one transaction.
7. Do not create a booking, reserve inventory, send a payment request or guarantee availability.
8. Never include raw token or guest contact in logs, analytics or audit context.

### 6.2 Guest enquiry read-back and revocation

- Require the original token; compare a derived verifier using a constant-time-safe mechanism where supported.
- Enforce expiry and revocation at every read.
- Return only the minimal guest-facing enquiry state; never reveal provider private data or internal notes.
- Token must not be recoverable from the enquiry UUID, email or phone. No insecure Phase 1 recovery channel.
- Revocation and token expiry must be tested; avoid token enumeration and distinguishable error responses.

### 6.3 Anonymous report submission

- Validate the reason code, target ID and explanation size.
- Resolve the target server-side and enforce exactly one target.
- Apply the same abuse controls and privacy-safe logging.
- No direct anonymous read-back or report listing.
- A report alone does not automatically suspend a provider or property.

### 6.4 Administrator bootstrap and privileged operations

- One-time, owner-controlled bootstrap via private server-side operation; short-lived secret delivered outside Git and client apps.
- Bootstrap creates the initial administrator authorization, records an audit event and immediately disables/retires the bootstrap path.
- TOTP MFA must be enrolled and verified before privileged actions.
- Choose exactly one authoritative private role mapping or protected server-managed claim; do not create conflicting sources of truth.
- Every privileged request re-checks current admin authorization and MFA assurance server-side; stale client session claims alone are insufficient.
- Revocation must take effect promptly, including relevant session/token invalidation; exact Supabase behavior must be proven in tests.
- Admin actions and their audit events should commit atomically. Ordinary client roles cannot write, update or delete audit rows.
- No admin powers from user-editable metadata, email domain, self-registration or client-supplied flags.

### 6.5 Provider moderation, verification and listing edits

- Provider submission cannot self-approve.
- Public eligibility is a single reusable predicate shared by public projections and tests.
- A material edit must atomically hide the listing and return it to the approved re-review state; non-material edits are limited to the three approved operational groups.
- A new pending verification submission does not erase a still-valid verified outcome. Trusted admin hold/suspension is separate.
- The authoritative verified record must be selected deterministically, including validity/expiry semantics. Do not infer “verified” from any historical verified row.
- Image changes to the approved image set trigger re-review according to the approved policy.

## 7. Storage design and controls

Two separate buckets are required; names are fixed by the approved baseline:

- `property-images`: public listing photographs only; approved file types JPEG, PNG and WebP; maximum 5 MiB per file; maximum 10 images per property; path binds provider/property/image identity.
- `verification-evidence`: private evidence; approved PDF/JPEG/PNG; maximum 10 MiB per document and five documents per submission; no public URL.

Storage policies must validate object ownership/path against the authenticated provider and authoritative database relationship. Do not trust folder names supplied by the client. Public image delivery must be gated by current property eligibility, not merely object existence; test the chosen delivery design for suspended/unpublished listings. Verification downloads use short-lived authorized retrieval and must never leak through public listing views.

Object deletion is not an ordinary cascading database delete. Upload failure, replacement, moderation removal and cleanup must have retryable, auditable orphan handling. Retention and backup disposal remain blocked on the approved legal/privacy schedule.

### 7.1 Public-bucket eligibility limitation — mandatory design review

The approved baseline calls for a public `property-images` bucket, while also requiring unpublished, suspended or otherwise ineligible listings to disappear from public discovery. These are not identical controls: a Supabase public bucket serves an object to anyone who has its URL and does not use Storage SELECT RLS to re-check current property eligibility. Hiding a listing in a view does not revoke a previously known public object URL, and cache behavior can extend exposure.

Before implementing Storage, the implementation review must explicitly choose and test one of these approaches:

1. **Preserve the approved public bucket:** treat listing images as public assets once uploaded; ensure no private/verification material is ever placed there; remove or replace objects when a listing becomes ineligible, with documented cache/CDN behavior and retryable cleanup. This does not provide immediate authorization revocation for an already-known URL.
2. **Require access-time eligibility enforcement:** use a private bucket and short-lived signed URLs or a trusted image-delivery proxy that re-checks current eligibility. This changes the previously approved public-bucket direction and therefore requires explicit owner approval before implementation.

Do not claim that RLS on a public bucket prevents direct reads. Do not upload real provider images until the chosen exposure behavior is approved and tested. The same distinction must appear in the security test report.

## 8. CityHaus-specific test plan and acceptance evidence

The existing 16/16 identity harness and G01–G10 fixture checks prove only that generic test scaffolding operates. They are not CityHaus security evidence. Acceptance requires tests against the actual CityHaus schema, actual RLS/grants, actual trusted operations and local Storage.

| Test group | Minimum acceptance cases |
|---|---|
| Migration integrity | Unique ordered names; clean apply; repeatable deterministic schema; upgrade from prior migration; no destructive implicit changes |
| Structural security | RLS on every exposed table; explicit grants; no public default grants; no anon core writes; no SECURITY DEFINER exposure; invoker-safe views |
| Anonymous | Only eligible public projections; private data denied; direct table writes denied; malformed/spam submissions rejected; rate limit/honeypot behavior; report target validation |
| Provider A/B | Own permitted records; cross-provider SELECT/INSERT/UPDATE/DELETE denied; cannot reassign ownership; cannot alter moderation, verification, role, reviewer or audit fields |
| Public eligibility | Independently toggle each of five conditions and prove listing disappears from every public projection |
| Material edit | Each allowed non-material field remains visible; each material/unlisted field hides listing pending review; image-set changes trigger review |
| Verification | Pending re-submission preserves still-valid outcome; explicit admin hold removes eligibility; expired/rejected outcome does not satisfy verified eligibility; evidence private |
| Guest token | High entropy; raw token returned once; verifier-only storage; expiry; revocation; no token in logs; predictable UUID cannot read enquiry |
| Administrator | Forged metadata denied; no MFA denied; valid trusted admin + TOTP assurance allowed; revoked role/session denied; bootstrap one-time; every privileged action audited |
| Storage | Public images only; file size/MIME/count/path enforcement; cross-provider access denied; verification evidence private; suspended/unpublished listing delivery blocked |
| Audit | Provider/anon cannot read or write; ordinary admin cannot update/delete; actor, target and action attributed; no secrets/PII in context |
| Privacy/data lifecycle | No guessed retention job; no cascades deleting history; closure state transition; legal schedule gate documented |

**Required evidence bundle for implementation PR:** migration list and schema diagram/table relationship summary; completed RLS/grant matrix; function/Edge Function contracts and threat notes; test command and raw summarized results; local Supabase version/runtime versions; storage tests; security/performance advisor results if available in a disposable test project; deviations and reasons; proof no hosted project was modified.

A test is PASS only if it ran against the actual CityHaus objects under the relevant database/API identity. A static inspection, empty-schema guardrail, generic fixture or unexecuted test is NOT RUN, not PASS.

## 9. Local validation, rollback and recovery

### 9.1 Local-only validation order

1. Record CLI, Docker, PostgreSQL and Supabase local-stack versions.
2. Start a disposable local Supabase stack only; verify its database major version matches the configured PostgreSQL 17 target.
3. Apply all migrations to a clean database with `supabase db reset`; inspect the complete migration output.
4. Run `supabase test db` and all CityHaus-specific pgTAP/SQL tests.
5. Exercise API roles through realistic non-superuser connections where possible; do not rely solely on `SET ROLE` under a superuser.
6. Run Storage upload/download/denial tests against local Storage.
7. Run schema guardrails and compare deterministic schema dumps.
8. Inspect RLS policies, grants, view definitions, function search paths and exposed schemas.
9. Run query plans for actual public browse and provider inbox paths; add indexes only when justified.
10. Record all failures and rerun after fixes. No claim of passing while tests are skipped or vacuous.

### 9.2 Migration failure and rollback strategy

- Prefer forward-fix migrations over rewriting history. Never edit a merged migration.
- Each migration PR must identify transactional behavior and any PostgreSQL statements that cannot run inside a transaction.
- Before any hosted migration (which is separately gated), require a verified backup/restore path, maintenance/impact assessment, migration dry-run on a production-like disposable clone, expected duration, data-integrity checks and a written recovery decision.
- For a failed local migration, discard/recreate the disposable database and rerun from clean state; do not point cleanup scripts at hosted databases.
- For a future hosted failure, stop further migrations, preserve logs and state, assess whether the migration partially committed, and choose a reviewed forward fix or restore plan. Do not improvise destructive rollback or drop user data.
- Data backfills, object cleanup and irreversible transformations require separate migration steps and explicit review.
- No hosted migration, backup, project selection or deployment is authorized by Batch 14.

## 10. Implementation work packages after separate authorization

The implementation phase should be split into reviewable pull requests:

1. **I-0 — Environment and compatibility:** local Supabase/PostgreSQL 17, Docker, CLI, config review; no hosted project.
2. **I-1 — Core relational schema:** tables, constraints, FKs, indexes, timestamp triggers; no permissive API access.
3. **I-2 — Trusted identity/admin foundation:** authoritative role source, bootstrap retirement, TOTP/MFA assurance, revocation tests.
4. **I-3 — RLS and public projections:** least-privilege grants, policies, listing eligibility predicate, provider isolation.
5. **I-4 — Trusted anonymous operations:** enquiry/report submission, guest token issuance/read-back, abuse controls.
6. **I-5 — Storage:** separate buckets, ownership/path checks, public eligibility behavior, private evidence access.
7. **I-6 — Behavioral security and hardening:** full identity matrix, audit consistency, adversarial tests, query plans, advisors.
8. **I-7 — Readiness review:** documentation, evidence bundle, unresolved gates and recommendation for the next authorization decision.

Each implementation PR remains separate and reviewable. A failed CI or security test blocks progression; repair and rerun before advancing. No automatic merge or deployment is implied by a passing CI.

## 11. Authorization checkpoints

The following approvals are distinct:

| Checkpoint | Required approval |
|---|---|
| Batch 14 plan | Documentation review only |
| Start local implementation/code changes | Separate explicit owner authorization |
| Select or configure hosted Supabase project | Separate explicit owner authorization |
| Apply any hosted migration or modify hosted Auth/Storage | Separate explicit owner authorization after migration/security review |
| Production deployment or public release | Separate explicit owner authorization after verification |
| Paid service/plan, irreversible data operation, destructive action or material scope change | Separate explicit owner authorization |

No approval in Batches 1–14 overrides these gates. The next permissible action after Batch 14 is owner review of this implementation plan and an explicit decision on whether to authorize local-only implementation. Even if local-only implementation is approved, hosted work remains prohibited until separately approved.

## 12. Batch 14 completion checklist

- [x] Preserves the approved 11-table inventory and product invariants.
- [x] Defines an ordered migration sequence without creating migrations.
- [x] Defines role-based access expectations and RLS/grant guardrails.
- [x] Defines trusted anonymous and administrator operation contracts.
- [x] Defines Storage separation and access expectations.
- [x] Defines CityHaus-specific adversarial test acceptance evidence.
- [x] Defines local validation and failure recovery strategy.
- [x] Separates local implementation, hosted migration and production release approvals.
- [x] Records unresolved external evidence and commercial-launch gates.
- [x] Makes no hosted, destructive, paid or deployment changes.

**Batch 14 outcome:** Implementation planning is complete. The database is not implemented, local compatibility is not yet proven, and hosted execution remains unauthorized.
