# CityHaus Batch 12 — Detailed Schema and Security Review

**Status:** Technical review; technical recommendations approved by owner; remaining product/policy decisions reserved for explicit confirmation  
**Date:** 9 December 2026  
**Baseline:** Batch 11 owner-approved 11-table inventory, responsibilities, relationships and integrity rules  
**Branch:** `docs/batch-12-schema-review-only`  
**Related:** Issue #1; draft PR #2  
**Scope:** Documentation only. No SQL migrations, RLS/grants, Storage policies, Auth configuration, hosted project changes, deployment, destructive action or merge.

## 1. Executive result

Batch 11 is a sound high-level baseline. The review found no reason to add a twelfth core table. The proposed technical design below preserves all 11 tables and uses supporting views, indexes, constraints, triggers and narrowly scoped trusted operations where necessary.

The baseline is **not yet SQL-ready**. The main remaining decisions are security-sensitive and must not be silently implemented:

1. Exact public provider-field allowlist and whether public contact details are opt-in.
2. Trusted write path for anonymous enquiries and reports, including rate limiting, bot controls and guest-token issuance.
3. Trusted administrator role mapping/bootstrap, MFA enforcement and prompt session revocation.
4. Verification submission representation and document-reference storage.
5. Non-material property-field allowlist and the atomic material-edit/re-review transition.
6. Retention schedule, legal/privacy review, backup expiry and deletion/anonymization procedures.
7. Location hierarchy validation and authoritative location dataset.
8. SMTP/email delivery and operational configuration.

The owner has approved the Batch 12 technical recommendations. This accepts the proposed technical direction, including PostgreSQL conventions, constraints, restrictive foreign keys, indexes, token protection, trusted write-path pattern, MFA safeguards, RLS/grant principles, Storage protections and behavioral security test requirements. Items marked **OWNER DECISION REQUIRED** that determine product policy, public disclosure, provider eligibility, operational ownership, retention periods or exact deployment boundaries remain open and must be explicitly resolved before implementation.

## 2. Cross-cutting PostgreSQL conventions

| Concern | Recommended baseline | Reason / guardrail |
|---|---|---|
| IDs | `uuid`; generate with `gen_random_uuid()` where not Auth-derived | Consistent with Batch 1/11 |
| Auth identity | `profiles.id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT` | One application profile per Auth identity; closure is controlled, not an Auth cascade |
| Timestamps | `timestamptz NOT NULL DEFAULT now()`; interpret/store UTC | Avoid timezone ambiguity |
| Updated timestamps | Trusted `BEFORE UPDATE` trigger on mutable tables | Do not trust client-supplied timestamps |
| Status storage | `text` plus named `CHECK` constraints initially | Easier controlled evolution than PostgreSQL enum migrations |
| Currency | `char(3)` constrained to `PGK` for Phase 1 | Prevent mixed-currency assumptions |
| Amount | `numeric(12,2)` | Exact monetary arithmetic; no floating point |
| Dates | `date` for requested check-in/check-out | Phase 1 enquiry does not promise time-of-day availability |
| Coordinates | `numeric(9,6)` latitude and `numeric(9,6)` longitude, nullable, with range checks | Optional; no PostGIS dependency |
| Text | `text` with explicit length checks at trusted write boundary | Avoid arbitrary truncation; set product-specific limits before migration |
| FK defaults | Explicit `ON DELETE RESTRICT ON UPDATE RESTRICT` unless an exception is documented | Preserve history and prevent implicit destructive behavior |
| Schemas | Keep private tables/functions outside broad anonymous exposure where practical; explicitly configure Data API exposure | Least privilege |
| RLS | Enable and force RLS on application tables where compatible with trusted operations | Defense in depth; privileged service paths remain separately controlled |

Use `CHECK` constraints for row-local invariants. Use unique/partial indexes for uniqueness. Use composite foreign keys or narrowly scoped triggers for cross-row ownership invariants. Do not rely on application UI validation.

## 3. Table-by-table candidate column and constraint matrix

These are detailed design recommendations, not migrations. Exact text-length limits, some nullability choices and some field allowlists still need owner approval.

### 3.1 `profiles`

- `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT`.
- `account_status text NOT NULL DEFAULT 'active'`; CHECK in `active`, `suspended`, `closure_pending`, `closed`.
- `display_name text NOT NULL`.
- `contact_email text NULL`, `contact_phone text NULL`; private only. Do not duplicate Auth credentials unnecessarily.
- `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`, `closed_at timestamptz NULL`.
- CHECK: `closed` requires `closed_at IS NOT NULL`; non-closed statuses should not imply a completed closure.
- Account status changes other than a provider closure request must be trusted-server/admin controlled. A provider cannot self-suspend or reopen a closed account.

### 3.2 `provider_profiles`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `profile_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE RESTRICT`.
- `provider_type text NOT NULL CHECK (provider_type IN ('individual','business'))`.
- `public_display_name text NOT NULL`, `public_description text NULL`.
- Private business identity fields, if collected, must be explicitly separated/classified and never included in public projections.
- Public contact fields (candidate: `public_email`, `public_phone`, `public_whatsapp`) are nullable and must be individually allowlisted; they must not be copied from private profile contacts automatically.
- `created_at`, `updated_at` as above.
- Provider type is immutable through ordinary profile updates. A change requires a trusted, audited process.
- Do not add a provider-editable verification-status column. Derive provider-visible status from the latest applicable `verification_records` entry or a restricted view.

**Approved technical direction:** Use an explicit public field allowlist and require provider opt-in for each public contact method. Candidate public fields are public display name, public description, and individually opted-in public email, phone and WhatsApp. Keep private business identity and profile contact details out of public projections. No broad `SELECT *` view. Exact UI wording and field-level consent capture remain implementation details.

### 3.3 `locations`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `name text NOT NULL`, `location_type text NOT NULL CHECK (location_type IN ('province','district','llg','ward'))`.
- `parent_location_id uuid NULL REFERENCES locations(id) ON DELETE RESTRICT`.
- `country_code char(2) NOT NULL DEFAULT 'PG' CHECK (country_code = 'PG')`.
- `is_active boolean NOT NULL DEFAULT true`; `created_at`, `updated_at`.
- Root Province rows have no parent; District parent must be Province; LLG parent District; Ward parent LLG. A normal CHECK cannot validate a referenced row's type; enforce through a carefully reviewed trigger or trusted directory-import function.
- Add uniqueness for normalized name within parent and level only after confirming how duplicate names/official codes are represented. Prefer a stable official source code column if the dataset provides one; do not invent codes.

### 3.4 `properties`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `provider_profile_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT`.
- `location_id uuid NOT NULL REFERENCES locations(id) ON DELETE RESTRICT`.
- `locality_label text NULL`, `address_text text NULL`.
- `title text NOT NULL`, `description text NOT NULL`.
- `property_type text NOT NULL CHECK` against the ten approved categories: `hotel`, `guesthouse`, `lodge`, `resort`, `apartment`, `house`, `private_room`, `hostel`, `homestay`, `campsite_eco_stay`.
- `latitude numeric(9,6) NULL`, `longitude numeric(9,6) NULL`; range checks; require both null or both non-null.
- `price_amount numeric(12,2) NULL`; `currency_code char(3) NOT NULL DEFAULT 'PGK' CHECK (currency_code = 'PGK')`.
- `pricing_basis text NOT NULL CHECK` in `per_night`, `per_room_night`, `per_person_night`, `per_month`, `per_stay`, `quote_on_request`.
- CHECK: amount is NULL exactly when pricing basis is `quote_on_request`; otherwise amount is greater than zero. Zero/negative advertised prices are not silently accepted.
- `capacity integer NOT NULL` with positive-value check. Category-specific minimum/maximum values remain open and should not be guessed.
- `moderation_status text NOT NULL DEFAULT 'draft'` CHECK in `draft`, `submitted`, `approved`, `rejected`, `suspended`.
- `publication_status text NOT NULL DEFAULT 'inactive'` CHECK in `active`, `inactive`.
- `submitted_at`, `reviewed_at` nullable timestamptz; `reviewed_by uuid NULL REFERENCES profiles(id) ON DELETE RESTRICT`; provider-visible rejection/suspension reason separate from private reviewer notes.
- `created_at`, `updated_at`.
- Public eligibility is derived: property moderation approved AND publication active AND provider account active AND provider verification eligibility satisfied as defined by the approved policy AND no administrative block. Do not store a client-writable `is_public`.
- A material edit must atomically remove public eligibility and require re-review. No previous approved snapshot is retained in Phase 1.

**Approved technical direction:** Material listing changes must atomically remove public eligibility and require re-review; use an explicit allowlist for non-material operational edits. The precise non-material field list and whether verified-provider status is a hard publication prerequisite remain product-policy decisions to settle before implementation.

### 3.5 `property_images`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `property_id uuid NOT NULL REFERENCES properties(id) ON DELETE RESTRICT`.
- `storage_path text NOT NULL UNIQUE`; must match the approved provider/property/image UUID path convention and must be generated/validated at a trusted boundary.
- `alt_text text NOT NULL`, `display_order integer NOT NULL CHECK (display_order >= 0)`.
- `is_primary boolean NOT NULL DEFAULT false`.
- `created_at timestamptz NOT NULL DEFAULT now()`.
- Partial unique index: one primary image at most per property (`WHERE is_primary`). Require at least one primary only at the listing-submission workflow boundary, not while a draft is incomplete.
- Enforce max 10 images/property and 5 MiB/JPEG/PNG/WebP at trusted upload/storage boundary; a simple row CHECK cannot enforce aggregate count or inspect actual bytes.
- Do not cascade-delete metadata until a controlled object cleanup process has succeeded.

### 3.6 `amenities`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `name text NOT NULL`, `slug text NOT NULL UNIQUE`, `description text NULL`.
- `is_active boolean NOT NULL DEFAULT true`, `display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0)`.
- `created_at`, `updated_at`.
- Slug is a stable lowercase identifier; catalogue changes are admin-only. Do not hard-code initial values until approved seed data is prepared.

### 3.7 `property_amenities`

- `property_id uuid NOT NULL REFERENCES properties(id) ON DELETE RESTRICT`.
- `amenity_id uuid NOT NULL REFERENCES amenities(id) ON DELETE RESTRICT`.
- `created_at timestamptz NOT NULL DEFAULT now()`.
- Composite primary key `(property_id, amenity_id)`.
- Provider writes must verify property ownership and active amenity status; public reads follow public-property eligibility.
- Restrictive deletion is preferred initially; a future explicitly approved cleanup may delete junction rows only after parent deletion rules are established.

### 3.8 `reservation_requests`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `property_id uuid NOT NULL`, `provider_profile_id uuid NOT NULL`; both reference a unique pair on properties: add `UNIQUE (id, provider_profile_id)` to properties and a composite FK `(property_id, provider_profile_id)` to `properties(id, provider_profile_id)`. This prevents a mismatched recipient and preserves the recipient chosen at enquiry creation.
- `guest_name text NOT NULL`; `guest_email text NULL`; `guest_phone text NULL`; CHECK at least one contact value is present.
- `check_in date NOT NULL`, `check_out date NOT NULL`, CHECK `check_out > check_in`.
- `guest_count integer NOT NULL CHECK (guest_count > 0)`; `message text NOT NULL`.
- `status text NOT NULL DEFAULT 'new'` CHECK in `new`, `viewed`, `responded`, `closed`, `spam`.
- One-current-response candidate fields: `provider_response text NULL`, `response_by_profile_id uuid NULL REFERENCES profiles(id) ON DELETE RESTRICT`, `responded_at timestamptz NULL`. Response sender must resolve to the owning provider's authenticated profile. A later response replaces the current response; do not imply a conversation history.
- `guest_token_hash bytea NOT NULL` (or fixed-length text encoding); store only a cryptographic hash of a high-entropy random token, never the raw token. `guest_token_expires_at timestamptz NOT NULL`, `guest_token_revoked_at timestamptz NULL`.
- `created_at`, `updated_at`.
- Token is returned only once through the trusted submission flow and must not appear in logs, analytics, audit context or ordinary provider views. Token rotation/recovery semantics need a defined secure channel.
- Server-side submission validates dates, guest count, text lengths/contact formats, property publication eligibility and current owner; rate limit and honeypot/bot controls are required.
- Provider cannot change guest-submitted content, token fields, recipient or property association. Provider may change only permitted status and response fields.

**Approved technical direction:** Keep one current provider response on `reservation_requests` in Phase 1; do not add a response-history table. Use a narrowly scoped trusted anonymous submission/read-back endpoint with server-side validation, rate limiting, bot controls and one-time guest-token issuance. The specific endpoint/deployment boundary and secure token recovery channel remain operational decisions to settle before implementation.

### 3.9 `verification_records`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `provider_profile_id uuid NOT NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT`.
- `verification_type text NOT NULL CHECK (verification_type IN ('individual','business'))`; require it to match provider type at submission time.
- `status text NOT NULL DEFAULT 'pending'` CHECK in `pending`, `action_required`, `verified`, `rejected`, `expired`. `not_submitted` is a provider display state when no submission exists, not a persisted submission row.
- `submitted_at timestamptz NOT NULL DEFAULT now()`, `reviewed_at timestamptz NULL`, `reviewed_by uuid NULL REFERENCES profiles(id) ON DELETE RESTRICT`.
- `provider_feedback text NULL`, `internal_reviewer_notes text NULL`.
- Candidate `evidence_objects jsonb NOT NULL` containing up to five structured object references and non-sensitive metadata (object key, declared type, byte size, created timestamp). Validate schema, count, size and content at trusted upload boundary; never put document bytes or extracted sensitive contents in JSON.
- Multiple rows represent successive submissions/history. Partial unique index permits at most one current actionable submission per provider (statuses pending/action_required); terminal records remain historical. A verified provider resubmission/re-verification policy must be explicitly defined.
- Private bucket `verification-evidence`; max five documents/submission, 10 MiB each, PDF/JPEG/PNG only. No public URLs; authorized short-lived retrieval only.

**Approved technical direction:** Represent successive verification submissions as separate `verification_records` rows, and store validated non-sensitive evidence object references in a bounded JSONB array within each submission. Keep at most one active pending/action-required submission per provider. Whether verified providers may start a new submission while the previous verified record remains authoritative is a provider-policy decision still to settle.

### 3.10 `reports`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `property_id uuid NULL REFERENCES properties(id) ON DELETE RESTRICT`.
- `provider_profile_id uuid NULL REFERENCES provider_profiles(id) ON DELETE RESTRICT`.
- CHECK exactly one target is populated: `(property_id IS NOT NULL) <> (provider_profile_id IS NOT NULL)`.
- `reporter_profile_id uuid NULL REFERENCES profiles(id) ON DELETE RESTRICT`; NULL means anonymous. Optional reporter contact only if necessary and separately protected.
- `reason_code text NOT NULL CHECK` in the seven approved reasons: `false_or_misleading_listing`, `suspected_scam_or_fraud`, `incorrect_pricing_or_availability`, `unsafe_or_unsuitable_accommodation`, `inappropriate_content`, `provider_misconduct`, `other`.
- `explanation text NULL`; `status text NOT NULL DEFAULT 'new'` CHECK in `new`, `under_review`, `action_required`, `resolved`, `dismissed`.
- `reviewed_by uuid NULL REFERENCES profiles(id) ON DELETE RESTRICT`; `reviewed_at timestamptz NULL`; private reviewer notes; `created_at`, `updated_at`.
- A report must not automatically suspend a target. Reporter identity/contact and report content are admin-private.

### 3.11 `admin_audit_logs`

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- `actor_profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT`.
- `action text NOT NULL` using stable namespaced identifiers (for example `property.approved`); validate through trusted code and optional CHECK allowlist only when stable.
- `target_type text NOT NULL` constrained to approved target categories; `target_id uuid NOT NULL`.
- `context jsonb NOT NULL DEFAULT '{}'::jsonb` with strict allowlist of non-sensitive keys/values; no tokens, secrets, document content, guest contact or reporter identity.
- `occurred_at timestamptz NOT NULL DEFAULT now()`.
- Append-only: no UPDATE/DELETE grants to API roles; trigger rejects ordinary mutation; inserts only through trusted administrative operations. Readers restricted to authorized administrators.
- Keep actor profile identity stable for audit; account closure must not cascade-delete it. Target descriptor is intentionally polymorphic and need not FK to every target table.

## 4. Index recommendations

Create only indexes justified by the expected access paths. Candidate indexes:

- `provider_profiles(profile_id)` UNIQUE (also enforces one-to-one).
- `locations(parent_location_id, location_type, is_active)`; add a normalized-name/official-code unique index only after source data is known.
- `properties(provider_profile_id, moderation_status, publication_status)`.
- `properties(location_id, moderation_status, publication_status)`.
- `properties(property_type, moderation_status, publication_status)`.
- Partial public browse indexes aligned with actual filters, e.g. `(location_id, property_type)` WHERE moderation approved and publication active; public eligibility also includes provider state, so query plan must be checked.
- `property_images(property_id, display_order)`; partial unique `property_id` WHERE `is_primary`.
- `amenities(slug)` UNIQUE.
- `property_amenities(amenity_id, property_id)` for reverse amenity filtering; composite PK already supports property-first lookup.
- `reservation_requests(provider_profile_id, status, created_at DESC)`; `reservation_requests(property_id, created_at DESC)`; unique index on token hash.
- `verification_records(provider_profile_id, submitted_at DESC)`; partial unique index for one active submission per provider.
- `reports(status, created_at DESC)`; `reports(property_id, status)` and `reports(provider_profile_id, status)` partial indexes where target is non-null.
- `admin_audit_logs(actor_profile_id, occurred_at DESC)`; `admin_audit_logs(target_type, target_id, occurred_at DESC)`; `admin_audit_logs(occurred_at DESC)` if audit review requires time-range scans.

Avoid speculative GIN/full-text/geospatial indexes until real query patterns and query plans justify them. Standard PostgreSQL only; no PostGIS in Phase 1.

## 5. Foreign-key deletion and retention policy

Default to RESTRICT for all core relationships. In particular, never cascade-delete profiles, providers, properties, enquiries, verification submissions, reports or audit records as a side effect of account closure.

- Account closure is a state transition and controlled data-minimization workflow, not a SQL DELETE cascade.
- Preserve audit actor identity and required historical attribution; anonymize/pseudonymize only through a controlled, reviewed procedure.
- Guest/reporter personal data may later be removed or anonymized only under a documented retention schedule and approved legal/privacy review.
- Property image object cleanup is a separate storage lifecycle process; database deletion must not silently orphan public objects.
- Exact retention periods, backup expiry and disposal evidence remain open. No period is invented here.

## 6. Security and authorization review

### 6.1 Public read surface

Do not grant anonymous SELECT on broad private base tables. Provide narrow `security_invoker = true` views (or equivalently restricted read interfaces) for:
- Public property cards/details with only approved listing fields.
- Public provider profiles with the final allowlist.
- Property images joined to currently public properties.
- Active locations and active amenities.

Verify view owner/invoker behavior, underlying grants and RLS on the target Supabase/PostgreSQL version. No public view may include guest, private profile, legal identity, verification, moderation notes, reporter or audit fields.

### 6.2 Provider access

For each authenticated operation, derive provider identity through `auth.uid() → profiles.id → provider_profiles.profile_id`. Never accept a provider UUID as proof of ownership.

- Providers can read/update only permitted own profile/provider fields.
- Providers can manage own properties subject to moderation field allowlists and state transitions.
- Providers can mutate images only for own eligible property state; storage object path must match trusted ownership.
- Providers can manage only enquiries routed to their own properties; guest-submitted fields and recipient IDs remain immutable.
- Providers can read their own verification status/feedback, not internal notes/evidence metadata beyond what is needed for upload management.
- Providers cannot read reports or audit logs, including reports about themselves.

### 6.3 Anonymous writes

Anonymous direct table grants/policies should be avoided for complex enquiry/report submission. Prefer a narrowly scoped trusted endpoint that:
1. Validates input and target eligibility.
2. Derives recipient from the property's current owner.
3. Applies rate limits, honeypot/bot checks and duplicate-abuse controls.
4. Generates high-entropy guest token and stores only a hash.
5. Inserts the minimum permitted fields.
6. Returns the token once over the submission response and never logs it.

The endpoint's credential, deployment, secret handling and operational cost must be reviewed. No paid CAPTCHA/SMS dependency is introduced. A similar narrow endpoint may accept reports. Endpoint choice and deployment boundary remain operational decisions to settle before implementation.

### 6.4 Administrator authorization

The owner-approved direction is trusted server-managed authorization, TOTP-preferred MFA and audited grant/revocation. Before implementation, choose one authoritative role source and specify:
- First-admin bootstrap without public self-claim.
- Grant/revoke operation authorization and audit ordering.
- MFA assurance check before every privileged operation.
- Prompt revocation/session invalidation.
- Behavior when admin access is removed mid-session.
- Safe handling of break-glass recovery.

Do not implement a client-writable role table or trust `user_metadata`. No administrator identity may be inferred from email address alone.

### 6.5 RLS and grants

- RLS on every application table; FORCE RLS where appropriate and compatible with trusted server execution.
- Explicit grants by role and operation; no broad `ALL` grants.
- `anon`: no SELECT on private base tables; no UPDATE/DELETE; no unrestricted RPC execution.
- `authenticated`: only required operations on own rows; no privilege fields; no cross-provider access.
- Trusted service role/edge runtime: keep secrets server-side; use narrow operation boundaries, validate all inputs and write audit events atomically.
- Every UPDATE policy requires both `USING` and `WITH CHECK`.
- Avoid SECURITY DEFINER. If unavoidable, isolate in non-exposed schema, pin safe `search_path`, revoke default PUBLIC/anon/authenticated EXECUTE, grant only intended caller, validate identity/claims and test privilege boundaries.
- Do not assume a security-invoker view bypasses base-table grants or RLS; test actual behavior.

### 6.6 Storage

**Public `property-images`:**
- Public object retrieval is intentional; only non-sensitive listing photos may be stored.
- Writes/deletes require authenticated property ownership verified against database relationships and approved listing state.
- Object key must match `<provider_uuid>/<property_uuid>/<image_uuid>.<extension>`; validate path segments and UUIDs.
- Enforce max 10 objects/listing, 5 MiB/object, JPEG/PNG/WebP, actual content validation at trusted boundary, alt text, order and one primary image.
- Image-set change on approved listing triggers hide/re-review atomically.
- Do not assume Storage MIME metadata proves actual content.

**Private `verification-evidence`:**
- Private bucket; no public URLs or anonymous access.
- Provider can access only own submission evidence while permitted; reviewers retrieve via short-lived authorized URLs.
- Max 5 docs/submission, 10 MiB each, PDF/JPEG/PNG, actual content validation.
- Object path ties provider, submission and document UUID; prevent cross-provider path guessing.
- Deletion/cleanup follows retention/hold policy, not broad cascade.

## 7. Required behavioral security tests before any implementation can be accepted

At minimum, tests must exercise real schema and RLS with distinct identities, not only generic fixtures:

- Anonymous public browse returns only approved + active properties and allowlisted provider fields.
- Anonymous cannot query profiles, enquiries, verification records, reports, audit logs or private storage.
- Anonymous enquiry/report path rejects invalid/inactive/suspended targets, forged provider IDs, invalid dates/contact fields, oversized payloads and rate-limit abuse.
- Guest token is high entropy, one-time returned, hashed at rest, expires and can be revoked; predictable IDs do not grant access.
- Provider A cannot read/write Provider B's profile, properties, images, enquiries or verification records.
- Provider cannot set owner ID, provider type, moderation/reviewer fields, account status, verification outcome, response sender, token fields or audit fields.
- Submitted property and image set are locked; material change hides public listing pending re-review; non-material edits match approved allowlist.
- Provider cannot alter amenity catalogue or location hierarchy; only admins can.
- Report has exactly one target; report does not auto-suspend a listing/provider; reporter identity is hidden from provider.
- Verification evidence is private, limited by type/count/size, and reviewer retrieval is short-lived.
- Admin without required MFA cannot perform privileged operations; forged user metadata cannot grant admin; revocation invalidates access promptly.
- Audit records cannot be updated/deleted by anon, provider or ordinary admin; privileged actions append the expected minimal event.
- Account closure disables sign-in, revokes sessions, hides listings, stops new enquiry routing, and preserves justified historical records without cascades.
- Clean database migration apply, deterministic re-apply checks, Supabase security/performance advisors on a test project when explicitly authorized.

## 8. Batch 12 findings and owner decision gates

| ID | Finding / decision | Recommendation | Gate |
|---|---|---|---|
| B12-01 | PostgreSQL type/default/nullability matrix | Adopt Sections 2–3 as candidate baseline; finalize exact text limits | Owner review |
| B12-02 | Status representation | TEXT + CHECK constraints; retain approved status values | Owner review |
| B12-03 | Public provider fields | Explicit allowlist; public contact opt-in | Technical direction approved; consent UX to specify |
| B12-04 | Public listing eligibility | Approved + active + active provider + defined verification eligibility | Product eligibility rule still open |
| B12-05 | Enquiry recipient integrity | Composite FK tying property and provider pair | Owner review |
| B12-06 | Guest token | High-entropy token, hash at rest, expiry/revocation, never log | Owner review |
| B12-07 | Anonymous enquiry/report write path | Narrow trusted endpoint with validation/rate limiting/token issuance | Technical direction approved; deployment boundary open |
| B12-08 | Verification history/cardinality | One row per submission; bounded JSONB evidence refs; partial unique current submission | Technical direction approved; re-verification policy open |
| B12-09 | One current provider response | Keep response fields on reservation_requests; no response-history table in Phase 1 | Approved |
| B12-10 | FK deletion | RESTRICT by default; closure via controlled lifecycle/anonymization | Owner review |
| B12-11 | Admin authorization | Protected server-managed role source, TOTP MFA gate, audited grant/revoke and revocation | Technical direction approved; bootstrap details open |
| B12-12 | Property edits | Explicit allowlist and atomic hide/re-review for material edits | Technical direction approved; exact field list open |
| B12-13 | Location hierarchy | Parent-level validation via trusted trigger/import function; authoritative dataset | Technical direction approved; source dataset open |
| B12-14 | Indexes | Start with Section 4; validate query plans before adding advanced indexes | Owner review |
| B12-15 | Retention | No fixed durations until PNG legal/privacy and operational review | Owner decision required |

## 9. Explicit exclusions and next gate

This review does not create migrations, policies, grants, functions, Storage buckets or Auth settings. It does not connect to or modify a hosted Supabase project, deploy, merge PR #2, delete data, introduce paid services or expand the 11-table inventory.

The next approval should be a focused Batch 12 decision on the candidate PostgreSQL type/constraint/index/FK baseline and the owner-decision-required items in Section 8. Once those decisions are settled, prepare a final schema-freeze specification and a separate implementation authorization request. PR #2 remains a draft and must not be merged under the current authorization.


## 10. Owner approval record — Batch 12

On 9 December 2026, the owner approved the Batch 12 technical recommendations. The accepted technical direction is recorded above and includes the 11-table limit, PostgreSQL type/constraint conventions, text statuses with CHECK constraints, restrictive FK defaults, index strategy, explicit public projections, provider ownership enforcement, trusted anonymous-write pattern, hashed guest tokens, one current enquiry response, per-submission verification history with bounded JSONB evidence references, server-managed administrator authorization with MFA, RLS/grant safeguards, private verification evidence and the required security tests.

This approval is not authorization to create or apply migrations, alter hosted Supabase, configure production Auth/Storage, deploy, or merge the separate draft PR #2. Product-policy and operational decisions explicitly identified above—especially public listing eligibility, verified-provider re-submission behavior, retention periods, exact location source and endpoint deployment boundary—must be resolved before implementation. PR #2 remains separate because it contains broader database-foundation preparation and a reconstructed specification that has not been approved as a final replacement.
