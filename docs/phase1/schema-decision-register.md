# Schema decision register

Nothing below is a design; it is a list of what is **missing**. Status values: `ESTABLISHED` (stated in handover/Issue #1), `IMPLIED` (suggested by a name, needs confirmation), `UNDECIDED` (owner or spec must answer).

## 1. Relationships

| Relationship | Status | Source |
|---|---|---|
| Providers (individual and business) register; no buyer/guest account role | ESTABLISHED | Handover product rules |
| Provider owns their profile, properties, images, enquiries | ESTABLISHED | Handover product rules |
| Anonymous guests submit reservation enquiries | ESTABLISHED | Issue #1 |
| Public sees only approved, active properties + deliberately public provider fields | ESTABLISHED | Handover |
| Providers cannot approve own listing or verification | ESTABLISHED | Handover |
| Verification documents/records are private | ESTABLISHED | Handover |
| Admin authority assigned server-side, never from `user_metadata` | ESTABLISHED | Handover |
| profiles → auth user | APPROVED DIRECTION | One-to-one Auth-linked application profile |
| provider_profiles → profiles | APPROVED DIRECTION | One provider profile per Auth account in Phase 1 |
| properties → provider, → location | IMPLIED | ownership rule; README area filter |
| property_images → properties | IMPLIED | table name, ownership rule |
| property_amenities ↔ properties × amenities (junction) | IMPLIED | table name |
| reservation_requests → properties | IMPLIED | table name |
| verification_records → provider or property? | UNDECIDED | |
| reports → what is reported (property, provider, both?) and by whom | UNDECIDED | |
| admin_audit_logs → acting admin, audited object | UNDECIDED | |

## 2. Global decisions

| ID | Question |
|---|---|
| D-GEN-01 | Primary key type and convention (uuid vs bigint) |
| D-GEN-02 | Timestamp columns, type, and how `updated_at` is maintained; soft delete? |
| D-GEN-03 | Status columns: Postgres enum vs text + CHECK |
| D-GEN-04 | Naming conventions |
| D-GEN-05 | Price: type/precision, PGK-only column or currency column, rental period units |
| D-GEN-06 | Postgres extensions allowed (e.g. PostGIS for coordinates) |
| D-CONFIG-01 | Review CLI-default `supabase/config.toml` (major_version 17 vs target project; signup/confirmation settings; `auto_expose_new_tables`) |
| D-AUTH-01 | Phase 1 provider sign-in: Supabase Auth email/password for individual and business providers, email confirmation and secure email recovery; phone OTP deferred pending reliable affordable SMS. SMTP/email delivery setup and deliverability remain OPEN |
| D-ADMIN-01 | OWNER APPROVED direction: trusted server-controlled admin grants/revocation, protected server-managed authorization, secure first-admin bootstrap, audit access changes and prompt revocation/session invalidation. Exact implementation remains OPEN; never trust `user_metadata` or client input |
| D-PROD-01 | Reconcile README (guests/hosts, call/WhatsApp, offline payment) with handover (providers, enquiries) |
| D-LOOKUP-01 | Who maintains amenities and locations and whether seed data is required |

## 3. Per-table missing definitions

For every table, all columns, data types, nullability, defaults, unique and check constraints, foreign-key `ON DELETE` behaviour and indexes are UNDECIDED.

- **profiles** — link to auth user; provider type; contact fields; whether admin is represented here.
- **provider_profiles** — individual vs business attributes; exactly which fields are public (prototype has WhatsApp, Facebook); where verification state is exposed.
- **locations** — hierarchy, coordinates, public read.
- **properties** — property types and moderation workflow. Handover names draft, rejected, suspended, archived and a public "approved, active" state, but not full states/transitions or whether approval and active are one or two fields. Capacity, availability, editable fields after approval.
- **property_images** — storage path vs URL, ordering, primary image, limits, moderation, public/private bucket.
- **amenities / property_amenities** — who maintains lookup values and key/delete behaviour.
- **reservation_requests** — guest fields, dates, party size, message, status and response workflow; anonymous spam controls; personal-data retention; insert vs function; read-back permissions; must not imply payment or booking guarantee.
- **verification_records** — collected information, statuses, reviewer, provider visibility, retention.
- **reports** — who may report, reasons, status, reporter privacy, provider visibility.
- **admin_audit_logs** — logged actions, append-only enforcement, writers and readers.

## 4. Storage

Bucket names, public/private settings, size and MIME limits, path convention and storage policies are UNDECIDED. Known requirement: verification documents bucket must not be publicly readable.


## 5. Owner-approved technical foundations (3 December 2026)

- Separate private account/contact data (`profiles`) from deliberately public provider data (`provider_profiles`); the exact public-field allowlist remains to be defined.
- One provider profile per Auth-linked account for Phase 1.
- Public reads must use deliberately restricted views or equivalent narrow read interfaces, not broad table exposure.
- Use UUID identifiers, UTC timestamps and explicit foreign keys. Apply restrictive deletion to sensitive/history-bearing records; any cascade must be explicitly justified.
- Administrator privileges must use trusted server-managed authorization and must never derive from user-editable metadata. The exact provisioning mechanism remains a technical design item.
- Retain the 11 established core tables; supporting views/functions/triggers/policies are documented separately and do not expand the core table inventory.

## 6. Batch 2 owner approval — 3 December 2026

- PNG location hierarchy: Province → District → Local-Level Government (LLG) → Ward, with optional locality/village/town stored as a separate discovery label. The official NSO census hierarchy supports Province → District → LLG → Ward → Census Unit; CityHaus should not treat village/locality as an administrative government level.
- Listing structure: controlled accommodation category; numeric PGK amount with an explicit pricing basis; one independently enquirable accommodation offer per listing; separate listings for rooms that are priced/enquired independently.
- Moderation approval and publication activation should be separate controls; public visibility requires both approved moderation and active publication.

These Batch 2 decisions are owner-approved directions, not implementation authorization. Category-specific required fields, capacity rules, location-directory ownership/source data and detailed field constraints remain open.


## 7. Batch 4 owner approval — 3 December 2026

The owner approved the property image storage and publication security recommendations:

- Dedicated public Supabase Storage bucket `property-images` for public listing photographs only. Never store verification evidence, identity documents, guest messages or other private files there; a public bucket is retrievable by anyone with the object URL.
- Object path convention: `<provider-profile-uuid>/<property-uuid>/<image-uuid>.<extension>`.
- Only the authenticated owner of the parent property may upload, replace or delete its images; authorization must derive from trusted ownership relationships, not client-supplied IDs.
- Maximum 10 images per listing; maximum 5 MiB per image; JPEG, PNG and WebP only. Require useful alt text, a single primary image and explicit display order.
- Image set may be managed in draft, is locked while submitted for review, and changes to an approved listing's image set are material changes requiring re-review and temporary public hiding.
- Listing moderation covers its attached image set; no separate image moderation state in Phase 1 absent a demonstrated need.
- Cleanup of abandoned/replaced/deleted objects and upload abuse controls must be designed without broad destructive cascades.

Remaining technical details: trusted upload validation/content inspection, cleanup schedule, optimization and derivatives. This approval authorizes documentation only, not creation of a hosted bucket, policies, migrations or deployment.


## 8. Batch 5 owner approval — 3 December 2026

- Individual and business providers have separate verification evidence pathways. Individual evidence may include identity and authority to offer accommodation; business evidence may include registration and authority to represent the business. Exact checklists and acceptable alternatives remain to be defined.
- Adopt verification statuses: `not_submitted`, `pending`, `action_required`, `verified`, `rejected`, `expired`. Only trusted administrators control review outcomes and status changes.
- Providers can see status and actionable feedback; internal reviewer notes and evidence remain private.
- Use a dedicated private Supabase Storage bucket `verification-evidence`, UUID-based paths, provider-owner-scoped access and short-lived authorized reviewer retrieval. Never expose public object URLs.
- Maximum 5 documents per submission, 10 MiB each, PDF/JPEG/PNG only; validate actual file content at a trusted boundary.
- Privileged verification actions require protected audit records.
- Define retention/deletion before production, including rejected/incomplete submissions and account closure. Do not set a fixed period until PNG legal/privacy and operational requirements are reviewed.
- Approval authorizes documentation only, not bucket creation, storage policies, migrations, hosted changes or deployment.


## 9. Batch 6 owner approval — 3 December 2026

- Anonymous visitors may submit enquiries without registration. Required fields: guest name, at least one contact method (email or phone), requested check-in/check-out dates, guest count and message.
- Each enquiry is linked to one property and its owning provider; recipient ownership is derived from trusted property relationships.
- Enquiry statuses: `new`, `viewed`, `responded`, `closed`, `spam`. Providers may access/manage only enquiries for their own properties; administrators have authorized support/moderation access.
- Providers may respond through their authenticated workspace. Responses record sender and timestamp and do not confirm a booking, guarantee availability, lock inventory or process payment.
- Guests receive secure read-back of enquiry and provider response without accounts, using an unguessable token with only a protected representation stored. No predictable-ID or public-search access.
- Guest contact details, messages and responses remain private.
- Apply server-side rate limits, honeypot/equivalent bot detection and server-side validation of dates, guest count, message length and contact details. No paid CAPTCHA or SMS dependency is required in Phase 1.
- Define retention and controlled deletion/anonymization before production; preserve necessary audit evidence and avoid unnecessary personal data in logs. Important administrative enquiry actions are audited.
- Remaining details include date semantics, token lifecycle/delivery, rate thresholds, duplicate detection, response editing, status transition specifics and retention periods.
- Approval is documentation-only; it does not authorize database migrations, hosted changes, deployment or merge.


## 10. Batch 7 owner approval — 3 December 2026

- Anonymous visitors and authenticated providers may report listings or providers. Require a reason category; explanation is optional.
- Initial report reasons: false/misleading listing; suspected scam/fraud; incorrect pricing/availability claims; unsafe/unsuitable accommodation; inappropriate content; provider misconduct; other.
- Report statuses: `new`, `under_review`, `action_required`, `resolved`, `dismissed`. Only trusted administrators may change review status or final outcome. A report does not automatically suspend a listing/provider.
- Reporter contact details remain private; reported providers do not see reporter identity. Anonymous reporting must not collect unnecessary personal data. Report details/internal notes are restricted to authorized administrators.
- Important privileged actions must be audited: provider verification decisions; listing approvals/rejections/suspensions/reinstatements; report decisions; administrator-access changes; sensitive account/data-management actions.
- Each audit event records actor, action, affected record, timestamp and relevant non-sensitive context. Audit records are append-only for ordinary users and administrators; providers/anonymous users cannot read or modify them; only authorized administrative roles may read them; trusted server-side operations append events.
- Never put passwords, access tokens, identity documents or unnecessary personal data in audit entries.
- Define audit retention and secure archival/deletion before production. Exact event schema, reader-role design, archival controls and retention period remain open.
- Approval is documentation-only; no database migration, hosted changes, deployment or merge is authorized.


## 11. Batch 8 owner approval — 3 December 2026

- Authorized administrators maintain the official Province → District → Local-Level Government (LLG) → Ward location directory. Providers select from approved records and cannot create or modify administrative hierarchy entries.
- Optional village, settlement, suburb or town names are separate locality/search labels, not administrative levels.
- Providers may request corrections or report missing locations; only authorized administrators change the official directory.
- Property geographic coordinates (latitude/longitude) are optional and must not be a prerequisite for listing creation or publication.
- Authorized administrators maintain the controlled amenities catalogue. Providers select approved active amenities and cannot create arbitrary or duplicate catalogue entries; attachment is limited to their own properties.
- Use standard PostgreSQL capabilities for initial location search/filtering. Consider PostGIS only if demonstrated radius-search or distance-sorting requirements justify the added complexity.
- Remaining details: authoritative location dataset and import/matching process, coordinate validation/geocoding, correction-request workflow, initial amenity values/localization, and query/index design.
- Approval is documentation-only; no location-data import, database migration, hosted change, deployment or merge is authorized.


## 12. Batch 9 owner approval — 4 December 2026

- Phase 1 provider authentication: Supabase Auth email/password for individual and business providers; require email confirmation and secure email-based password recovery. Phone numbers are contact details, not sign-in factors. Defer phone OTP until a reliable, affordable SMS option is confirmed.
- Public registration is limited to individual and business providers. Provider type is chosen at registration and cannot be changed through ordinary profile editing. No guest/buyer accounts or public administrator registration.
- Administrator access is granted/revoked only through trusted server-controlled operations, using protected server-managed authorization (such as protected app metadata or an equivalently protected private role mapping). Never trust client input or user-editable metadata. Secure first-admin bootstrap, audit access changes and make revocation effective promptly, including session invalidation or equivalent safeguards.
- Require MFA for administrators before privileged work; prefer TOTP to avoid SMS dependency. Providers use ordinary authentication in Phase 1.
- Use secure email recovery and generic responses that do not reveal whether an email is registered. Providers may request account closure; listings, enquiries, verification evidence and audit records follow a defined retention/deletion/anonymization policy. Do not automatically erase records required for security, legal or audit reasons.
- Apply server-side rate limits to registration, sign-in and recovery; keep service-role credentials/secrets out of mobile clients; use secure session handling and sign-out/revocation; test unauthorized access, cross-provider isolation and privilege escalation.
- O-19 is now OWNER APPROVED for the Phase 1 authentication direction; SMTP/email delivery setup, quotas, provider selection, cost and deliverability remain OPEN. The exact admin bootstrap/claim implementation, MFA enforcement, session revocation and rate thresholds remain OPEN.
- O-20 remains PARTIALLY OWNER APPROVED; exact account-closure, retention, legal/privacy and deletion/anonymization rules remain OPEN.
- Approval is documentation-only. No hosted Supabase Auth configuration, database migration, production change, deployment, paid service or PR merge is authorized.

## 13. Batch 10 owner approval — 9 December 2026

- Provider account lifecycle: `active`, `suspended`, `closure_pending`, `closed`. Restricted states are set only by trusted server-side operations/authorized administrators; providers may request closure but cannot self-suspend.
- Confirmed closure disables sign-in and revokes sessions, deactivates/hides listings, stops new enquiry routing, preserves existing enquiries/responses only as justified by retention policy, and restricts verification evidence/private records. No automatic transfer of listings/enquiries. Reopening requires a controlled administrative process.
- Apply data minimization and purpose limitation. Keep private account/contact data separate from public provider data; protect guest contacts/messages, verification evidence, internal moderation notes and reporter identities; keep credentials, tokens and unnecessary personal data out of logs; provide a controlled provider-data correction process.
- Retain enquiry personal data only for legitimate operational, dispute-resolution, security or legal purposes. Restrict access to relevant providers and authorized administrators. Delete or anonymize data when no longer necessary, retaining only justified non-personal operational records. Guest read-back tokens must be protected, revocable and subject to controlled expiry.
- Keep verification evidence private and retain only as necessary for verification, review/appeal and applicable obligations; securely dispose of it when no longer justified while preserving a necessary verification outcome separately. Preserve important audit events with minimal metadata, append-only controls and controlled archival/deletion.
- Use restrictive foreign-key deletion for enquiries, verification history and audit-sensitive records; no automatic cascade deletion of sensitive history. Use anonymization/pseudonymization where identity is no longer needed but justified historical records must remain.
- Establish a documented retention schedule and review applicable PNG legal/privacy obligations before commercial launch. Exact periods and legal interpretations require appropriate review; do not guess them.
- Remaining open: exact retention periods by data category; legal basis and privacy notice; backup expiry, archival and disposal evidence; detailed closure confirmation, appeal/reopening and exceptional recovery procedures.
- Approval is documentation-only; no migrations, hosted Supabase or production changes, deployment, paid services, destructive operations or PR merge are authorized.


## 14. Batch 11 owner approval — schema and relationship baseline (OWNER APPROVED — 9 December 2026)

The owner approved retaining the established 11 core tables and adopting the table responsibilities, relationship directions and integrity principles recorded in Section 14 of the reconstructed specification. This resolves the high-level relationship questions as follows:

- `profiles.id` ↔ `auth.users.id`: one-to-one UUID identity link.
- `provider_profiles.profile_id` → `profiles.id`: unique FK, one provider profile per account.
- `properties.provider_profile_id` → `provider_profiles.id`; `properties.location_id` → `locations.id`.
- `locations.parent_location_id` → `locations.id` for the approved Province → District → LLG → Ward hierarchy.
- `property_images.property_id` → `properties.id`.
- `property_amenities.property_id` → `properties.id`; `property_amenities.amenity_id` → `amenities.id`; composite primary key on the pair.
- `reservation_requests.property_id` → `properties.id`; `reservation_requests.provider_profile_id` → `provider_profiles.id`, with recipient derived from property ownership.
- `verification_records.provider_profile_id` → `provider_profiles.id`.
- `reports` targets exactly one of `properties` or `provider_profiles`; nullable reporter profile FK supports anonymous reports.
- `admin_audit_logs` records a trusted actor identity and typed target descriptor; exact actor/target retention implementation remains a detailed design item.

Integrity baseline: UUIDs, UTC timestamps, explicit FKs, unique provider profile per account, unique property/amenity pair, at most one primary image per property, exactly one report target, restricted public read interfaces, server-derived ownership, trusted admin operations, restrictive deletion for sensitive/history-bearing data, and no unapproved expansion beyond 11 core tables.

The candidate fields and table responsibilities are documented in specification Section 14. They are the approved design baseline, not a claim that exact SQL types, nullability, defaults, every constraint or index are finalized. Remaining detailed design items include verification submission/document cardinality, response representation, public provider-field allowlist, exact constraints/indexes/FK actions, auth/admin implementation, retention periods and storage cleanup/validation.

Batch 10's account lifecycle/privacy/retention direction is fully owner-approved; exact retention periods and PNG legal interpretations remain open and require appropriate review.

This is documentation-only approval. No migrations, RLS/grant implementation, hosted Supabase changes, storage buckets/policies, Auth configuration changes, deployment, paid services, destructive actions or PR merge are authorized.


---

## 9. Batch 11–13 reconciliation — owner-approved decisions (10 December 2026)

The historical OPEN/UNDECIDED entries above are superseded wherever the following later approvals expressly resolve them. The retained authoritative details are in `docs/phase1/batch-12-schema-security-review.md`, `docs/phase1/batch-13-schema-freeze-decisions.md`, and the consolidated approval addendum in the Database and Backend Specification v1.0.

### Batch 11 — core schema baseline

- Exactly 11 core tables: profiles, provider_profiles, locations, properties, property_images, amenities, property_amenities, reservation_requests, verification_records, reports, admin_audit_logs.
- Approved relationships, one provider profile per Auth account, private/public data separation, ownership derivation, exactly-one report target, historical audit target descriptor and restrictive history-sensitive deletion.
- No extra core table.

### Batch 12 — technical recommendations

- Approved UUID/UTC conventions, CHECK constraints for controlled states, explicit FK constraints and restrictive delete defaults, indexes, narrow public projections, explicit grants/RLS, server-trusted ownership, anonymous write boundary, hashed guest tokens, protected administrator authorization/MFA and required CityHaus-specific security tests.
- No SQL or hosted implementation is authorized by this approval.

### Batch 13 — product/security defaults

- Public provider fields limited to display name, provider type label, public description and independently opt-in/revocable phone/email/WhatsApp channels; private identity, contact and verification details excluded.
- Public listings require approved moderation, active publication, active provider account, verified authoritative provider outcome and no administrative hold.
- Pending re-verification does not silently revoke a still-valid verified outcome; explicit admin suspension remains possible.
- Only availability notes, check-in/check-out instructions and operational contact instructions are non-material edits. All unlisted fields default to material and trigger review/hiding.
- Anonymous enquiry/report writes and guest-token issuance use a trusted server-side boundary; no direct anonymous core-table writes.
- NSO administrative hierarchy is preferred only after source/coverage/identifier/reuse validation; otherwise use provenance-recorded admin curation.
- First administrator bootstrap is one-time, owner-controlled, server-side, short-lived, audited and immediately retired; TOTP MFA precedes privileged operations.
- Retention periods must not be guessed; qualified PNG legal/privacy review and a category schedule are pre-commercial-launch gates.
- Guest token is high entropy, returned once, stored as verifier/hash only, expiring/revocable and never logged; no insecure lookup recovery.
- One current enquiry response; constrained provider transitions; admin spam/intervention is trusted and audited.
- Admin authorization source selected as one authoritative private mapping or protected server claim; server re-checks authorization and MFA assurance for each privileged action.
- Amenities start as a small reviewed, stable-slug, administrator-managed catalogue.

### Still open / release gates

Exact retention periods and legal/privacy basis; NSO dataset validation; production SMTP selection/deliverability/cost; trusted function runtime and secret handling; exact Auth MFA/session revocation; account closure/recovery/appeals; licensing clearance; and migration-level details such as monetary precision, date/time semantics, verification cardinality/current-record rule, FK actions, indexes and storage cleanup. No guessed defaults.

