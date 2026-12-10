# CityHaus Database and Backend Specification v1.0 — Consolidated Owner-Approved Baseline

**Document status:** Consolidated owner-approved Phase 1 schema baseline; implementation details and release gates remain controlled  
**Version:** 1.0  
**Date:** 14 November 2026  
**Product:** CityHaus  
**Repository:** `JennyJoshua/CityHaus`  
**Implementation branch:** `phase1/supabase-db-foundation`  
**Related work:** Issue #1; draft PR #2

> **Document authority and limitation**
>
> The previously approved original document could not be recovered. This document reconstructs the specification from retained owner decisions, the Phase 1 handover, GitHub Issue #1, and the current preparation documents. It is not represented as a verbatim copy of the lost document.
>
> Confirmed product decisions are marked **CONFIRMED**. Technical designs that need owner approval are marked **PROPOSED**. Details that cannot safely be decided from available evidence are marked **OPEN**. No implementation authorization is implied by this draft.

---

## Owner approval record — 3 December 2026

The owner approved the following Batch 1 technical recommendations. These are binding Phase 1 architectural directions; exact field definitions and implementation details remain subject to the remaining specification review.

| Decision | Approved direction | Status |
|---|---|---|
| O-01 | Separate private account/contact information from deliberately public provider information. Public access must use a narrow, explicitly approved field allowlist. | OWNER APPROVED |
| O-02 | One provider profile per Supabase Auth account in Phase 1. | OWNER APPROVED |
| O-16 | Administrator authorization must be trusted and server-managed; never derive administrator powers from user-editable metadata. | OWNER APPROVED |
| O-17 | Use UUID identifiers, UTC timestamps and explicit foreign keys. Restrict deletion of sensitive/history-bearing records; any cascade must be explicitly justified. | OWNER APPROVED |

The owner also approved the use of deliberately restricted public read interfaces (such as narrow views with appropriate invoker security or equivalent restricted interfaces), rather than unrestricted anonymous access to whole provider/property tables.

This approval does not authorize schema implementation, hosted database changes, production deployment or merging PR #2. The remaining product and security decisions must be reviewed before the schema is frozen.


### Batch 2 — PNG locations and property listing structure (OWNER APPROVED — 3 December 2026)

The owner approved all five Batch 2 recommendations. They are binding Phase 1 product/schema directions, while exact columns, constraints, reference-data sourcing and workflow transitions remain subject to the remaining review.

| Decision | Approved direction | Status |
|---|---|---|
| O-03 | Use Province → District → Local-Level Government (LLG) → Ward as the PNG administrative hierarchy. Store optional village, settlement, suburb, town or neighbourhood as a separate locality label, not as an administrative level. | OWNER APPROVED |
| O-04a | Use a controlled initial accommodation-category catalogue: Hotel, Guesthouse, Lodge, Resort, Apartment, House, Private room, Hostel, Homestay, and Campsite / eco-stay. | OWNER APPROVED |
| O-04b | Use PGK initially and require an explicit pricing basis: per night, per room/night, per person/night, per month, per stay, or quote on request. | OWNER APPROVED |
| O-04c | One listing represents one independently enquirable accommodation offer. Separately priced rooms must be represented as separate listings. | OWNER APPROVED |
| O-06 | Keep administrator moderation approval separate from provider-controlled active/inactive publication. Public visibility requires both an approved moderation decision and active publication, plus an eligible provider/listing. | OWNER APPROVED |

The owner has not yet approved location-directory maintenance responsibility, exact location source data, coordinate policy, all category-specific required fields, capacity constraints, or the detailed moderation transitions and provider edit rules.

## 1. Purpose

Define the product-facing backend requirements, database architecture, data model, access control, storage, workflows, and acceptance criteria for the first CityHaus database foundation.

The specification is intended to guide implementation of a secure, maintainable Supabase/PostgreSQL backend for a national Papua New Guinea accommodation/property discovery platform.

## 2. Product decisions and principles

### 2.1 Confirmed owner decisions

| Decision | Owner decision | Status |
|---|---|---|
| D1 — Market | National, Papua New Guinea | CONFIRMED |
| D2 — Booking model | Direct | CONFIRMED |
| D3 — Brand | CityHaus | CONFIRMED |

### 2.2 Confirmed product rules from the Phase 1 handover and Issue #1

- Members of the public can browse and search without creating an account.
- There is no buyer/guest account registration role.
- Registration is for **Individual Providers** and **Business Providers**.
- Providers manage their own permitted provider information, properties, images, and enquiries.
- Public users see only properties that are approved and active, plus deliberately public provider information.
- Providers cannot approve their own properties or their own verification.
- Reservation requests are enquiries; they are not confirmed bookings, payments, or guarantees of availability.
- Integrated payments are outside Phase 1.
- PGK is the initial currency.
- Verification records and evidence documents are private.
- Administrator authority must be derived from a trusted server-controlled mechanism, never user-editable `user_metadata`.
- Cross-provider access to private data must be denied.
- The database foundation is Phase 1; Expo application integration is outside this phase.
- Licensing clearance remains deferred. Commercial launch is not authorized until inherited code licensing and reuse rights are resolved.

### 2.3 Product principles

1. Guest-first discovery: public browsing must not require registration.
2. Direct contact: CityHaus facilitates an enquiry to the relevant provider; it does not promise a confirmed reservation.
3. Provider accountability: providers control only their own permitted records.
4. Moderated publication: a provider cannot unilaterally publish or approve a property.
5. Privacy by default: identity, contact, enquiry and verification data are not public merely because a property is public.
6. PNG-first: location hierarchy, contact conventions, and PGK must support Papua New Guinea.
7. Auditable administration: privileged moderation and verification actions should be attributable and auditable.

## 3. Scope

### 3.1 Phase 1 database/backend scope

- Supabase project configuration for local development.
- PostgreSQL schema and ordered SQL migrations.
- Authentication-linked profile model for provider accounts.
- Individual and business provider profiles.
- Location, property, image, and amenity records.
- Direct reservation-enquiry records.
- Provider verification records.
- User-submitted reports.
- Administrative audit records.
- RLS, explicit grants, and trusted administrator authorization.
- Supabase Storage policies for property images and private verification evidence.
- Repeatable database, authorization, and storage tests.
- Setup and migration documentation.

### 3.2 Out of scope for Phase 1

- Expo/mobile application integration.
- Buyer or guest account registration.
- Integrated payments, deposits, commissions, refunds, or payment reconciliation.
- Guaranteed booking, inventory locking, or real-time availability guarantees.
- Automated identity verification through a paid third-party service.
- Commercial launch before licensing clearance.
- Production deployment or hosted migration without separate owner approval.

## 4. Users and authorization identities

| Identity | Description | Authentication |
|---|---|---|
| Anonymous visitor | Public user browsing and submitting an enquiry | No account |
| Individual provider | Person listing accommodation/property | Supabase Auth account |
| Business provider | Business listing accommodation/property | Supabase Auth account |
| Administrator/moderator | Trusted operator reviewing providers, properties, reports and verification | Authenticated identity plus trusted server-controlled authorization |

**OPEN:** The exact administrator provisioning mechanism must be selected before implementation. Recommended approach: a protected server-controlled role/claim or private database role mapping managed only through trusted administrative operations. Never trust a role supplied in user-editable metadata or by the client.

## 5. Backend architecture

### 5.1 Proposed architecture

- **Database:** Supabase-managed PostgreSQL.
- **Authentication:** Supabase Auth for individual and business provider accounts.
- **Authorization:** PostgreSQL grants and RLS; privileged workflows executed only through trusted server-side operations.
- **File storage:** Supabase Storage.
- **Schema management:** version-controlled SQL migrations in `supabase/migrations/`.
- **Tests:** disposable local/test database and distinct authorization identities.
- **Client:** Expo application integration is a later phase and must use only public client credentials; never service-role credentials.

### 5.2 Security boundaries

- Treat all client input as untrusted.
- RLS is mandatory on every exposed application table.
- Grant only the minimum required table, sequence, and function privileges.
- Use explicit policy roles such as `anon` and `authenticated`.
- Every UPDATE policy must have both `USING` and `WITH CHECK`.
- Avoid SECURITY DEFINER functions. Any necessary exception requires documented justification, restricted execution grants, safe search path, and caller validation.
- Views exposed through the API must use `security_invoker = true` where applicable.
- Do not expose private schemas or sensitive tables through the Data API.
- Do not store service-role keys or secrets in the mobile app or public repository.
- Do not use `raw_user_meta_data` or `user_metadata` as an authorization source.

## 6. Database model

The following 11 tables are the established Phase 1 table inventory. Their names are retained from the handover. The responsibilities below are confirmed at a high level; candidate columns are design proposals and must be checked against owner decisions before migrations are written.

### 6.1 `profiles`

**Purpose:** Application profile associated with a Supabase Auth user.

Proposed fields:
- `id` — UUID primary key, matching `auth.users.id`.
- `created_at`, `updated_at` — timestamps.
- `account_status` — proposed account lifecycle field.
- `display_name` — proposed display name.
- `contact_email` — proposed contact field, subject to privacy rules.
- `contact_phone` — proposed contact field, subject to privacy rules.

Rules:
- One application profile per Auth user.
- The client cannot assign itself administrator privileges.
- Do not make private contact information public by exposing this table.
- Private account/contact fields are held on `profiles`; intentionally public provider identity/contact fields are held separately on `provider_profiles`. **APPROVED DIRECTION**.
- Phase 1 permits one provider profile per Auth-linked `profiles` row. **APPROVED DIRECTION**.
- Exact field names, account statuses and field-by-field exposure remain subject to schema review.

### 6.2 `provider_profiles`

**Purpose:** Provider-specific information for individual and business providers.

Proposed fields:
- `id` — UUID primary key.
- `profile_id` — proposed FK to `profiles.id`.
- `provider_type` — proposed values `individual` or `business`.
- `public_display_name` — proposed public-facing name.
- `business_legal_name` — proposed private business identity field where applicable.
- `public_description` — proposed public description.
- `public_phone`, `public_email`, `public_whatsapp` — proposed contact fields; exact public exposure is an owner decision.
- `verification_status` — proposed read-only-to-provider status.
- `created_at`, `updated_at`.

Rules:
- A provider profile belongs to one authenticated profile.
- Provider type cannot be changed by arbitrary client updates after registration without a trusted process.
- Providers cannot write verification status.
- Only explicitly approved public fields may be exposed to anonymous users.
- One provider profile per Auth-linked account in Phase 1. **APPROVED DIRECTION**.
- Exact field names and public-field allowlist remain to be specified.

### 6.3 `locations`

**Purpose:** Structured Papua New Guinea location directory for property discovery.

Proposed fields:
- `id` — UUID primary key.
- `name` — location name.
- `location_type` — proposed hierarchy level.
- `parent_location_id` — optional self-reference for hierarchy.
- `country_code` — proposed country identifier, defaulting to PNG where appropriate.
- `latitude`, `longitude` — optional coordinates.
- `is_active` — proposed directory control.
- `created_at`, `updated_at`.

Rules:
- Public users may need to read active location values for search filters.
- Provider-submitted property locations must resolve to valid location records or follow an owner-approved custom-location process.
- **OWNER APPROVED (Batch 2):** use Province → District → Local-Level Government (LLG) → Ward as the PNG administrative hierarchy. Village, settlement, suburb or town names are optional locality/search labels, not administrative levels.
- **OWNER APPROVED (Batch 8):** authorized administrators maintain the official location directory; providers select from approved location records and cannot create or alter administrative hierarchy records.
- **OWNER APPROVED (Batch 8):** optional village, settlement, suburb or town locality labels are stored separately from the administrative hierarchy and may be used as searchable labels.
- **OWNER APPROVED (Batch 8):** providers may submit correction requests or report missing locations, but only authorized administrators may change the official directory.
- **OWNER APPROVED (Batch 8):** geographic coordinates are optional for properties; a listing must not be blocked solely because coordinates are unavailable.
- Authoritative source dataset, import/matching process, coordinate validation/geocoding and correction-request workflow details remain OPEN.

### 6.4 `properties`

**Purpose:** Accommodation/property listings submitted by providers and moderated before public publication.

Proposed fields:
- `id` — UUID primary key.
- `provider_profile_id` — proposed FK to `provider_profiles.id`.
- `location_id` — proposed FK to `locations.id`, selected from the approved directory.
- `locality_label` — proposed optional village, settlement, suburb or town label, separate from administrative location records.
- `title`, `description` — proposed listing content.
- `property_type` — proposed controlled classification.
- `address_text` — proposed optional address/area description.
- `latitude`, `longitude` — optional geographic coordinates; not required for listing creation or publication.
- `price_amount` — proposed numeric amount.
- `currency_code` — proposed PGK default.
- `capacity` — proposed guest capacity.
- `moderation_status` — proposed moderation lifecycle.
- `publication_status` — proposed active/inactive publication control.
- `submitted_at`, `reviewed_at`, `reviewed_by` — proposed moderation metadata.
- `created_at`, `updated_at`.

Rules:
- A provider may create and manage only their own permitted listings.
- Provider ownership must be derived from trusted identity relationships, not an arbitrary submitted owner ID.
- A provider cannot approve, publish, or alter reviewer-controlled fields.
- Anonymous users may read only approved and active listings.
- Draft, rejected, suspended, and archived listings must not be visible publicly.
- Public property reads must not reveal private provider, moderation, or verification fields.
- **OWNER APPROVED (Batch 2):** moderation approval is separate from provider-controlled active/inactive publication. Public visibility requires an approved moderation decision and active publication, plus an eligible provider/listing.
- **OWNER APPROVED (Batch 2):** use the controlled initial accommodation categories Hotel, Guesthouse, Lodge, Resort, Apartment, House, Private room, Hostel, Homestay, and Campsite / eco-stay.
- **OWNER APPROVED (Batch 2):** PGK is the initial currency, with an explicit pricing basis: per night, per room/night, per person/night, per month, per stay, or quote on request.
- **OWNER APPROVED (Batch 2):** one listing represents one independently enquirable accommodation offer; separately priced rooms are separate listings.
- Exact moderation states/transitions, category-specific required fields, capacity rules, provider edit-after-submission behavior, location directory maintenance/source data and coordinate policy remain OPEN.


### Batch 3 — property moderation and provider editing (OWNER APPROVED — 3 December 2026)

The owner approved all Batch 3 recommendations, including the conservative rule that a listing is hidden from public discovery while material changes are under review. These are binding Phase 1 workflow directions; exact field definitions and implementation mechanisms remain subject to schema/security review.

| Decision | Approved direction | Status |
|---|---|---|
| O-05 | Use separate moderation and publication status dimensions. Moderation states: `draft`, `submitted`, `approved`, `rejected`, `suspended`; moderation transitions and reviewer metadata are trusted-administrator controlled. | OWNER APPROVED |
| O-07 | Providers may edit drafts; submitted review content is locked, with withdrawal to draft permitted before a decision; rejected listings may be corrected and resubmitted; approved listings may change only non-material operational fields without review; material edits require review and the listing is hidden during that review; suspended listings require administrator reinstatement. | OWNER APPROVED |

**Approved transition and control rules**

- Draft → submitted: owning provider submits.
- Submitted → approved or rejected: trusted administrator decides and records reviewer identity/time; rejection includes a provider-visible reason, while internal reviewer notes remain private.
- Submitted → draft: owning provider may withdraw before an administrator decision.
- Rejected → editable draft → submitted: owning provider corrects and resubmits.
- Approved → suspended: trusted administrator suspends with a reason.
- Suspended → approved: trusted administrator reinstates after review.
- Providers cannot set or modify moderation status, reviewer identity, review timestamps or internal notes.
- Providers may deactivate an owned listing at any time. Activation is permitted only when the listing is approved and the provider is eligible.
- Public visibility requires approved moderation, active publication, an eligible provider and no administrative block/suspension. Enforce this in database read/security interfaces, not only in UI.
- Material changes to public-facing or decision-relevant content (including title, description, category, location, price/pricing basis and capacity) require a new review. The changed listing is not publicly visible while that review is pending; the previous approved version is not retained as a public snapshot in Phase 1.
- Non-material operational fields may be changed without resetting approval only where explicitly classified in the implementation field allowlist. That allowlist must be documented and tested before implementation.
- A suspended provider may submit a correction/appeal through a controlled process, but only a trusted administrator can reinstate the listing.

The owner selected the simpler Phase 1 approach: hide the listing during material-change review rather than retain a previous approved version. Do not add revision/snapshot tables or silently expand the established 11-table inventory. Exact appeal handling, withdrawal race handling and field-by-field materiality classification remain implementation details to be specified and tested.

### Batch 4 — property image storage and publication security (OWNER APPROVED — 3 December 2026)

The owner approved all five Batch 4 recommendations. The following are binding Phase 1 directions for the `property_images` table and Supabase Storage. Exact trusted upload-validation implementation, cleanup schedule and optimization/derivative processing remain technical design details.

**A. Bucket and visibility**

- Use one dedicated public Storage bucket named `property-images` for listing photographs only. Do not place identity documents, verification evidence, guest messages or other private files in this bucket.
- Public object retrieval is acceptable because listing photographs are intended for public display; therefore, never upload confidential or personally sensitive material. A public bucket means anyone with an object URL may retrieve that object, so application-table RLS alone cannot make an uploaded object private.
- Use a separate private bucket for verification evidence, to be reviewed under O-13; do not create it as part of this decision.

**B. Upload and object-path controls**

- Proposed object path: `<provider-profile-uuid>/<property-uuid>/<image-uuid>.<extension>`. Generate identifiers server-side or use validated UUIDs; never accept arbitrary paths or overwrite another provider's object.
- Upload, replace and delete operations must be restricted to the authenticated owner of the parent property, using trusted ownership relationships. Do not rely on a client-supplied provider ID.
- Permit image changes while a listing is in draft. Once submitted, lock its image set while review is pending. For an approved listing, adding, replacing, reordering or removing a public image is treated as a material listing change: hide the listing during review under the approved Batch 3 rule.
- Public display must reference only image metadata attached to a currently public/approved/active listing. Removing an image from the listing must also remove or safely orphan-and-clean its Storage object through a controlled process.

**C. Initial upload limits and formats**

- Maximum 10 images per listing.
- Maximum 5 MiB per image.
- Accept JPEG, PNG and WebP only; reject SVG, animated formats and other file types in Phase 1.
- Validate declared MIME type, extension and actual file content where a trusted upload-processing layer is available. Storage MIME metadata alone is not proof of file content.
- Require a useful alt-text description; allow a single primary image and an explicit display order.

**D. Moderation and safety**

- Listing moderation approval covers the listing content and its attached image set. Any image-set change after approval requires re-review and temporarily removes the listing from public discovery.
- No separate image-moderation status is proposed for Phase 1 unless a distinct review need is demonstrated; the parent listing moderation controls public exposure.
- Define a cleanup process for abandoned uploads, replaced files and deleted listings. Do not use broad cascading deletion where it would destroy audit/history evidence.
- Apply rate/abuse controls at the trusted upload boundary; RLS and Storage policies must deny cross-provider object access for mutations.

**E. Approved directions and remaining technical details**

The owner approved: the public `property-images` bucket exclusively for public listing photographs; provider/property/image UUID path convention; owner-only mutations; maximum 10 images per listing and 5 MiB per image; JPEG, PNG and WebP only; required alt text, one primary image and explicit order; image-set locking while submitted; and treating image-set changes after approval as material changes that hide the listing during review. Verification evidence remains excluded and must use a separately designed private storage boundary. The exact trusted upload-validation implementation, cleanup schedule, thumbnail/derivative processing and image optimization remain technical design details. No bucket or hosted resource is created by this approval.

### Batch 5 — provider verification and private evidence (OWNER APPROVED — 3 December 2026)

The owner approved the verification pathways, status model, private evidence storage boundary, upload limits, provider feedback/privacy rules, auditability and pre-production retention requirement.

**A. Separate verification pathways**

- Maintain distinct evidence requirements for individual providers and business providers.
- Individual-provider evidence may include identity documentation and evidence that the person is authorized to offer the accommodation.
- Business-provider evidence may include business registration evidence and evidence that the submitting person is authorized to represent the business.
- These are evidence categories, not a requirement to collect every possible document. Define the exact accepted evidence checklist and any alternatives before implementation.

**B. Verification lifecycle and decision authority**

- Adopt exactly these initial verification statuses: `not_submitted`, `pending`, `action_required`, `verified`, `rejected`, and `expired`.
- Only trusted administrators may set review outcomes or change administrator-controlled verification status. Providers must not approve themselves or edit reviewer-controlled fields.
- Provider-visible feedback must explain the action required or decision reason sufficiently for the provider to respond; internal reviewer notes remain private.
- Record verification decisions and other privileged verification actions in protected administrator audit records.

**C. Private evidence storage**

- Use a dedicated private Supabase Storage bucket named `verification-evidence`; it must never be publicly readable and must not issue public object URLs.
- Use UUID-based object paths and trusted ownership checks. Providers may upload and retrieve only evidence belonging to their own permitted verification submission; trusted reviewers may retrieve evidence through authorized operations.
- Use short-lived signed URLs or an equivalent authorized retrieval mechanism when file access is needed. Keep reviewer notes and sensitive evidence metadata private.
- Initial submission limits: maximum 5 documents per submission, maximum 10 MiB per document, and PDF, JPEG or PNG only. Validate actual file content at a trusted boundary; declared MIME type or extension alone is insufficient.

**D. Retention and deletion**

- Define and document a retention/deletion policy before production, including rejected/incomplete submissions, account closure, legal or operational holds, audit evidence and secure object deletion.
- Do not invent a fixed retention period in this draft. Confirm applicable PNG legal/privacy obligations and operational requirements before setting periods.
- This approval is for specification and repository documentation only. It does not authorize creating the hosted bucket, storage policies, database migrations or deployment.

### 6.5 `property_images`

**Purpose:** Metadata for property photographs stored in Supabase Storage.

Proposed fields:
- `id` — UUID primary key.
- `property_id` — proposed FK to `properties.id`.
- `storage_path` — proposed object path; avoid treating arbitrary client URLs as trusted.
- `alt_text` — proposed accessibility description.
- `display_order` — proposed sort order.
- `is_primary` — proposed primary-image indicator.
- `moderation_status` — proposed review status if image moderation is required.
- `created_at`.

Rules:
- Providers can manage images only for properties they own, subject to the approved listing workflow and storage controls.
- Public image access is intended only for listing photographs; the proposed `property-images` bucket is public, so confidential/personal material must never be uploaded there.
- Proposed limits: 10 images per listing; 5 MiB per image; JPEG, PNG and WebP only.
- Proposed path: `<provider-profile-uuid>/<property-uuid>/<image-uuid>.<extension>`.
- Public display must be tied to an eligible public listing; image mutations must follow the parent listing's moderation state.
- **OWNER APPROVED (Batch 4):** use the dedicated public `property-images` bucket for listing photographs only; path `<provider-profile-uuid>/<property-uuid>/<image-uuid>.<extension>`; owner-only mutations; maximum 10 images per listing and 5 MiB per image; JPEG/PNG/WebP only; required alt text, one primary image and explicit display order; lock image set during submission review; and treat image-set changes on approved listings as material changes requiring re-review and temporary public hiding. Verification evidence must not be stored in this bucket.

### 6.6 `amenities`

**Purpose:** Controlled catalogue of property features/amenities.

Proposed fields:
- `id` — UUID primary key.
- `name` — display name.
- `slug` — stable identifier.
- `description` — optional explanation.
- `is_active` — proposed catalogue control.
- `display_order` — proposed ordering.
- `created_at`, `updated_at`.

Rules:
- **OWNER APPROVED (Batch 8):** authorized administrators maintain the controlled amenities catalogue.
- Providers select from approved active amenities and cannot create duplicate or arbitrary catalogue entries.
- Providers may attach permitted amenities only to their own properties; public display follows the parent property's visibility.
- Exact initial amenity values, localization and catalogue update workflow remain OPEN.

### 6.7 `property_amenities`

**Purpose:** Many-to-many relationship between properties and amenities.

Proposed fields:
- `property_id` — proposed FK.
- `amenity_id` — proposed FK.
- `created_at`.

Proposed key: composite primary key `(property_id, amenity_id)`.

Rules:
- Provider changes must be restricted to amenities attached to the provider's own property.
- Public reads follow parent property visibility.
- Exact deletion behavior: **OPEN**.

### 6.8 `reservation_requests`

**Purpose:** Anonymous guest enquiries about a specific property, routed to its owning provider. An enquiry and any provider response are not a confirmed reservation.

Proposed fields:
- `id` — UUID primary key.
- `property_id` — FK to the enquired property.
- `provider_profile_id` — recipient provider, derived from trusted property ownership.
- Guest name and at least one contact method (email or phone).
- Requested check-in/check-out dates, guest count and message.
- Enquiry status and timestamps.
- Provider response content and sender/timestamp association; exact normalized representation remains a schema-design decision.
- A securely generated guest read-back token represented only by a protected hash or equivalent non-reversible verifier; never expose a predictable record identifier as an access credential.

**OWNER APPROVED — Batch 6 (3 December 2026)**

- Anonymous visitors may submit enquiries without registering. Require guest name, at least one contact method (email or phone), requested check-in/check-out dates, guest count and message.
- Each enquiry is associated with one property and its owning provider. The recipient provider is derived from trusted property ownership, not a client-supplied provider ID.
- Adopt statuses `new`, `viewed`, `responded`, `closed`, and `spam`. Providers may update only the permitted workflow state for enquiries routed to their own properties; authorized administrators may manage enquiries for support/moderation. Enforce ownership and protected transitions server-side.
- Providers may respond through their authenticated workspace. Record response sender and timestamp. Responses may describe availability, price and conditions but never constitute a confirmed booking, payment, guarantee or inventory lock.
- Provide secure guest read-back of the enquiry and provider response without requiring an account. Use an unguessable, securely generated access token; store only a protected representation and do not expose records through predictable IDs or public search.
- Keep guest contact details, messages and responses private; only the intended provider and authorized administrators may access them.
- Apply server-side rate limits, honeypot or equivalent bot detection, and server-side validation of dates, guest count, message length and contact details. Do not require paid CAPTCHA or SMS services for Phase 1.
- Define enquiry/contact/response retention and controlled deletion or anonymization before production. Preserve necessary audit evidence; avoid unnecessary logging of contact details or message contents.
- Record important administrative actions involving enquiries in protected audit records.

**Remaining technical details:** precise date/time and availability semantics, secure token lifecycle and delivery/recovery method, rate-limit thresholds and implementation, duplicate detection, response editing rules, retention periods, deletion/anonymization schedule and detailed status transition rules.
### 6.9 `verification_records`

**Purpose:** Private provider-verification submissions, evidence references and administrator review outcomes.

Proposed fields:
- `id` — UUID primary key.
- `provider_profile_id` — FK to the provider profile.
- `verification_type` — individual or business pathway / evidence category.
- `status` — one of `not_submitted`, `pending`, `action_required`, `verified`, `rejected`, `expired`.
- `submitted_at`, `reviewed_at`, `reviewed_by` — trusted workflow metadata.
- Provider-visible actionable feedback, separate from private internal reviewer notes.
- Private evidence object references and timestamps, with exact normalized structure to be finalized during schema design.

Rules:
- Verification records, evidence references, reviewer notes and documents are private.
- Individual and business providers follow separate evidence pathways. Individual evidence may include identity and authority to offer accommodation; business evidence may include registration and authority to represent the business. Exact accepted-document checklists and alternatives remain to be defined.
- Only trusted administrators control review outcomes/status; providers cannot approve themselves or edit reviewer-controlled fields.
- Providers may see their current status and actionable feedback, but not internal reviewer notes.
- Privileged verification decisions/actions must be recorded in protected administrator audit records.
- Evidence is stored only in the dedicated private `verification-evidence` bucket. Maximum 5 documents per submission, 10 MiB each; PDF, JPEG and PNG only. Use UUID-based paths, owner-scoped upload/retrieval and short-lived authorized reviewer access.
- Define retention/deletion rules, including account closure and rejected/incomplete submissions, before production. No fixed retention period is set until legal/privacy and operational review.

### 6.10 `reports`

**Purpose:** Private reports and complaints about individual listings or providers.

Proposed fields:
- `id` — UUID primary key.
- Target reference to one property or one provider profile; exact database constraint/representation to be finalized.
- Optional reporter profile reference for authenticated reporters; anonymous reports do not require an account.
- `reason_code`, optional explanation/details and status.
- Trusted reviewer identity and review timestamps.
- Created/updated timestamps.

**OWNER APPROVED — Batch 7 (3 December 2026)**

- Allow anonymous visitors and authenticated providers to report a property listing. Reports may target a listing or a provider.
- Require a reason category and allow an optional explanation. Initial categories: false/misleading listing; suspected scam/fraud; incorrect pricing/availability claims; unsafe/unsuitable accommodation; inappropriate content; provider misconduct; other.
- Adopt statuses `new`, `under_review`, `action_required`, `resolved`, and `dismissed`. Only trusted administrators may change review status or record the final outcome.
- A report does not automatically suspend a listing or provider; moderation decisions remain a separate trusted-admin action.
- Keep reporter contact details private. Do not disclose reporter identity to the reported provider. Anonymous reports must not collect unnecessary personal information.
- Restrict report details and internal review information to authorized administrators. Reporters and providers do not gain access to private report records or internal moderation notes.
- Reporting endpoints must be protected against abuse and must validate target and reason data server-side.

Remaining details: optional reporter contact collection, anonymous-report abuse controls, target representation/constraints, notification policy and retention period.

### 6.11 `admin_audit_logs`

**Purpose:** Protected, append-only record of important privileged administrative actions.

Proposed fields:
- `id` — UUID primary key.
- `actor_id` — trusted administrator identity.
- `action` — stable action identifier.
- `target_table` / `target_type` and `target_id` — affected record reference.
- Optional non-sensitive context and moderation reason.
- `created_at` — immutable UTC event timestamp.

**OWNER APPROVED — Batch 7 (3 December 2026)**

- Record important privileged actions, including provider verification decisions; listing approvals, rejections, suspensions and reinstatements; report decisions; administrator-access changes; and sensitive account/data-management actions.
- Each event records actor, action, affected record, timestamp and relevant non-sensitive context.
- Audit records are append-only for ordinary application users and administrators. Providers and anonymous visitors cannot read or modify them.
- Restrict audit reading to authorized administrative roles. Only trusted server-side operations may append audit records.
- Never record passwords, access tokens, identity documents or unnecessary personal data in audit entries.

Remaining details: exact event catalogue/schema, immutable-write enforcement, narrowly scoped audit-reader roles, archival/deletion process and retention period must be defined before production.

## 7. Relationships and integrity

The following relationships are proposed from table responsibilities, not confirmed original schema decisions:

- `profiles.id` ↔ `auth.users.id` (one-to-one).
- `provider_profiles.profile_id` → `profiles.id`.
- `properties.provider_profile_id` → `provider_profiles.id`.
- `properties.location_id` → `locations.id`.
- `property_images.property_id` → `properties.id`.
- `property_amenities.property_id` → `properties.id`.
- `property_amenities.amenity_id` → `amenities.id`.
- `reservation_requests.property_id` → `properties.id`.
- `verification_records.provider_profile_id` → `provider_profiles.id`.
- `reports` target relationships → properties and/or providers, subject to approved reporting model.
- `admin_audit_logs` actor and target references → trusted identities and audited entities, subject to audit design.

**OPEN:** Exact FK delete/update actions, unique constraints, indexes, cascade strategy, soft deletion and retention behavior must be approved. Avoid cascading deletion of records that are legally, operationally or audit-sensitive.

## 8. Proposed workflow definitions

The product rules establish that moderation and enquiries exist, but the exact original state machines were not recovered. The following are proposals for owner review only.

### 8.1 Property moderation proposal

Possible states:
- `draft`
- `submitted`
- `under_review`
- `approved`
- `rejected`
- `suspended`
- `archived`

Publication eligibility should require both an approved moderation decision and an active publication state. Only trusted administrators may approve, reject or suspend. Providers may edit draft/rejected content; changes to approved content may require re-review. Exact transitions and edit rules require approval.

### 8.2 Provider verification proposal

Possible states:
- `not_submitted`
- `pending`
- `under_review`
- `verified`
- `rejected`
- `expired`

Only trusted administrators may set review outcomes. The provider may submit or replace evidence through an authorized process. Exact states, evidence and re-verification rules require approval.

### 8.3 Reservation enquiry proposal

Possible states:
- `new`
- `viewed`
- `responded`
- `closed`
- `spam`

These states describe communication workflow only. None means a booking is confirmed or paid. Exact state transitions and whether guests can check an enquiry using a secure token require approval.

### 8.4 Report workflow (OWNER APPROVED — Batch 7)

Use statuses `new`, `under_review`, `action_required`, `resolved`, and `dismissed`. Only trusted administrators may change report-review status or record outcomes. A report does not itself suspend a property or provider; any moderation action is a separate administrator decision. The initial reason categories and reporter-privacy rules are recorded in section 6.10. Exact status transitions and notifications remain implementation details.

## 9. Row Level Security and permission requirements

The table below defines minimum security intent. It is not SQL and does not authorize implementation of unresolved behaviors.

| Resource | Anonymous | Provider | Administrator |
|---|---|---|---|
| Profiles | No private profile access | Own permitted profile only | Trusted administrative access |
| Provider profiles | Deliberately public fields only | Own permitted fields | Trusted administrative access |
| Locations | Read active public lookup values, if approved | Read for listing forms | Manage catalogue |
| Properties | Read approved + active only | Manage own permitted listings | Moderate and administer |
| Property images | Read images of public properties only | Manage own property images | Moderate/administer |
| Amenities | Read active catalogue values, if approved | Attach permitted amenities to own property | Manage catalogue |
| Property amenities | Follow property visibility | Manage own property relationships | Administer |
| Reservation requests | Submit only; no broad read | Read/respond only for own properties | Trusted administrative access |
| Verification records | Denied | Own permitted submission/status view only, subject to approved privacy design | Trusted review access |
| Reports | Submit a report; no read | Submit a report; no read of private reports | Trusted moderation access |
| Admin audit logs | Denied | Denied | Restricted authorized administrative read; trusted server-side append only |

Additional requirements:
- Test Provider A against Provider B data for every provider-owned table.
- Prevent clients from changing owner IDs, verification outcomes, moderation states, admin role fields and audit records.
- Ensure views and RPC functions do not bypass the intended policies.
- Test Storage policies independently from table RLS.
- Do not rely on hiding UI controls as security.

## 10. Supabase Storage

Two logical storage categories are required by the Phase 1 handover:

### 10.1 Property images

- Use the dedicated public Supabase Storage bucket `property-images` for public listing photographs only.
- Object path: `<provider-profile-uuid>/<property-uuid>/<image-uuid>.<extension>`.
- Only the authenticated owner of the parent property may upload, replace or delete images, using trusted ownership relationships.
- Maximum 10 images per listing; 5 MiB each; JPEG, PNG and WebP only. Require useful alt text, one primary image and explicit display order.
- Lock the image set while submitted for review. Changes to an approved listing's image set are material and trigger re-review and temporary public hiding.
- Listing moderation governs image visibility. Define trusted content validation, abandoned-object cleanup and abuse controls before implementation.

### 10.2 Verification evidence

- Use the dedicated private Supabase Storage bucket `verification-evidence`; never make it publicly readable or expose public object URLs.
- Separate individual and business evidence pathways.
- Maximum 5 documents per submission; maximum 10 MiB per document; PDF, JPEG and PNG only.
- Use UUID-based object paths and trusted provider ownership checks. Providers may access only their own permitted evidence; authorized reviewers retrieve evidence through short-lived signed URLs or equivalent controlled access.
- Keep internal reviewer notes private. Providers see verification status and actionable feedback only.
- Validate actual file content at a trusted boundary.
- Define retention/deletion before production, including rejected/incomplete submissions and account closure; exact periods remain open pending legal/privacy and operational review.

### 10.3 Administrative audit records

- Audit records are protected and append-only for ordinary application users and administrators.
- Providers and anonymous visitors have no read or write access.
- Only trusted server-side operations append events; audit reading is restricted to authorized administrative roles.
- Capture actor, action, affected record, timestamp and non-sensitive context for the important privileged actions listed in section 6.11.
- Define event schema, archival/deletion controls and retention period before production. Never log credentials, tokens, identity documents or unnecessary personal data.

## 11. Data protection and privacy

- Collect only data necessary for provider onboarding, property discovery, enquiries, moderation and verification.
- Public property responses must use deliberately shaped restricted views (or an equivalent narrow read interface); do not expose whole rows containing private fields. **APPROVED DIRECTION**.
- Guest enquiry details are private and accessible only to the intended provider and authorized administrators.
- Verification documents and sensitive review notes are private.
- Avoid placing secrets, identity documents or unnecessary personal data in logs.
- Define retention and deletion rules before production launch.
- Establish a process for correcting provider data and handling account closure.
- Applicable PNG legal/privacy obligations must be reviewed before commercial launch; this specification does not constitute legal advice.

## 12. Data validation and performance

Proposed baseline requirements:
- Foreign keys for all approved relationships.
- Check constraints for valid numeric/date ranges and controlled values where appropriate.
- Unique constraints for stable identifiers and true one-to-one relationships.
- Index foreign-key columns and frequently filtered public search fields based on query patterns.
- Avoid speculative indexes without query justification.
- Use consistent UTC timestamps at the database boundary.
- Maintain `updated_at` consistently for mutable records.
- Use numeric fixed-precision types for money, never floating-point.
- Use a currency code alongside amounts if multi-currency support may be needed later; PGK remains the initial supported currency.
- Validate enquiry dates, capacity and required contact details server-side.
- Define pagination and sensible query row limits for public search.
- **OWNER APPROVED (Batch 8):** use standard PostgreSQL capabilities for initial location filtering and search. Do not add PostGIS in Phase 1 merely in anticipation of possible future use.
- **OWNER APPROVED (Batch 8):** consider PostGIS only if demonstrated requirements for radius-based search or distance sorting justify the additional extension and operational complexity.
- **OWNER APPROVED (Batch 8):** coordinates are optional; support coordinate-based discovery where available without making coordinates a universal listing prerequisite.

**OPEN:** Exact monetary precision, date/time semantics, location search/index strategy, criteria for any future geospatial extension, pagination limits and expected data volumes.

## 13. Migration and environment management

- All schema changes must be committed as ordered SQL migrations.
- Migrations must apply cleanly to a fresh local database.
- Migrations must be deterministic and reviewed before application.
- Seed only stable, approved reference data; do not invent production provider/property records.
- Local/test configuration must be clearly separated from hosted configuration.
- Never commit secrets or local environment files.
- No hosted Supabase project may be selected or modified as part of this specification drafting.
- Merging code into GitHub must not itself be treated as database deployment.
- Hosted migrations require a separate explicit owner approval and a reviewed backup/rollback plan.

## 14. Required verification and test matrix

Tests must use separate identities and verify both allowed and denied access.

| Test identity | Required tests |
|---|---|
| Anonymous visitor | Public approved/active property reads; cannot read drafts, rejected, suspended or archived properties; can submit permitted enquiry; cannot read private enquiries, verification or audit data |
| Provider A | Can manage own permitted profile/listings/images; cannot approve own property or verification; cannot change protected owner/status fields |
| Provider B | Same allowed operations for own data |
| Provider A against Provider B | Cannot read or alter Provider B private profile, properties, images, enquiries or verification data |
| Administrator | Trusted admin can perform approved moderation and verification tasks; unauthorized authenticated user cannot obtain admin powers |
| Storage | Public property image access follows listing publication; verification documents are never public; cross-provider object access is denied |
| Audit | Privileged actions are recorded; ordinary roles cannot alter or delete audit records |

Additional validation:
- Migration naming and ordering.
- Clean database application.
- RLS enabled on all exposed application tables.
- Least-privilege grants.
- No unauthorized SECURITY DEFINER functions.
- No unsafe views or public RPC execution.
- Storage policy tests.
- Schema consistency and migration repeatability.
- Supabase security/performance advisors where a test project is available.

A generic fixture test is not evidence of CityHaus security. Tests must run against the actual CityHaus schema.

## 15. Acceptance criteria for Phase 1

Phase 1 is complete only when:

1. All 11 approved core tables are implemented with owner-approved columns and relationships.
2. Constraints, indexes and timestamp handling are documented and tested.
3. RLS is enabled on every exposed application table.
4. Explicit grants and RLS policies enforce the permission matrix.
5. Anonymous guests can perform only approved public reads and enquiry submission.
6. Providers are isolated from each other's private data and can manage only their own permitted records.
7. Providers cannot approve their own listings or verification.
8. Trusted administrator access is implemented and tested without user-editable metadata authorization.
9. Property image and private verification storage policies are implemented and tested.
10. Audit records are protected against ordinary client modification.
11. Tests pass for anonymous, Provider A, Provider B, cross-provider denial and administrator access.
12. Fresh migrations apply cleanly and setup documentation is reproducible.
13. Any unresolved deviations are recorded and approved.
14. A pull request is reviewed by the owner; no automatic merge or hosted database deployment occurs.

## 16. Open decision register — owner approval required

These decisions were not recoverable from the retained records. They must be resolved before the affected implementation is finalized.

| ID | Decision required | Current state |
|---|---|---|
| O-01 | Exact provider profile fields and public/private field list | OWNER APPROVED — private account/contact data separated from deliberately public provider data; exact field allowlist still required |
| O-02 | Whether one Auth account may own multiple provider profiles | OWNER APPROVED — one provider profile per Auth account for Phase 1 |
| O-03 | Exact PNG location hierarchy and who maintains it | OWNER APPROVED — Province → District → LLG → Ward; authorized administrators maintain the directory; providers select approved records and may request corrections; optional locality labels remain separate. Authoritative source data/import process remains OPEN |
| O-04 | Property types, required fields, pricing units and capacity rules | PARTIALLY OWNER APPROVED — ten controlled accommodation categories, PGK pricing bases and one independently enquirable offer per listing approved; category-specific required fields and capacity rules remain OPEN |
| O-05 | Exact property moderation statuses and transitions | OWNER APPROVED — draft/submitted/approved/rejected/suspended; trusted-administrator moderation transitions |
| O-06 | Whether moderation approval and active publication are separate controls | OWNER APPROVED — independent moderation approval and provider active/inactive publication; both required for public visibility |
| O-07 | Provider edit rules after property submission/approval | OWNER APPROVED — draft editing, submitted lock/withdrawal, rejected edit-and-resubmit, approved material edits require review and temporary hiding, administrator reinstatement for suspended listings |
| O-08 | Property image bucket, limits, formats, paths and moderation | OWNER APPROVED — public `property-images` bucket for listing photos only; UUID paths; owner-only mutations; 10 images/listing, 5 MiB each, JPEG/PNG/WebP; image-set changes after approval require re-review |
| O-09 | Exact enquiry fields, date rules and guest contact requirements | OWNER APPROVED — anonymous guest enquiry; name, at least one email/phone contact, check-in/check-out dates, guest count and message; property and provider ownership association; exact date semantics remain open |
| O-10 | Enquiry status workflow, provider response and guest read-back | OWNER APPROVED — statuses new/viewed/responded/closed/spam; provider responses recorded with sender/time and are not bookings; secure token-based guest read-back without accounts; token lifecycle and transition details remain open |
| O-11 | Enquiry spam prevention and personal-data retention | OWNER APPROVED — server-side rate limits, honeypot/equivalent bot detection, server-side validation; no paid CAPTCHA/SMS requirement; define retention and controlled deletion/anonymization before production; exact thresholds/periods remain open |
| O-12 | Verification evidence types, statuses, reviewer workflow and retention | OWNER APPROVED — separate individual/business pathways; statuses not_submitted, pending, action_required, verified, rejected, expired; administrator-controlled outcomes; provider-visible actionable feedback, private reviewer notes; audit records; retention/deletion policy required before production (period OPEN) |
| O-13 | Verification document bucket and authorized retrieval rules | OWNER APPROVED — private `verification-evidence` bucket; UUID paths; owner-scoped provider access and authorized short-lived reviewer retrieval; maximum 5 documents/submission, 10 MiB each, PDF/JPEG/PNG only |
| O-14 | Report target types, anonymous reporting and report workflow | OWNER APPROVED — anonymous and authenticated users may report listings/providers; controlled reason categories; statuses new/under_review/action_required/resolved/dismissed; trusted-admin outcomes; reporter identity private; no automatic suspension |
| O-15 | Audit event schema, retention and authorized readers | PARTIALLY OWNER APPROVED — important privileged actions audited; actor/action/target/timestamp/non-sensitive context; append-only for ordinary roles/admins; read restricted to authorized admins; no secrets/sensitive documents; exact schema, retention and archival/deletion remain open |
| O-16 | Trusted administrator provisioning/authorization mechanism | OWNER APPROVED — trusted server-managed authorization; never user-editable metadata. Exact provisioning mechanism to be designed securely |
| O-17 | UUID and timestamp conventions, soft deletion and FK delete behavior | OWNER APPROVED — UUID identifiers, UTC timestamps, explicit foreign keys; restrictive deletion for sensitive/history-bearing records, with any cascade explicitly justified |
| O-18 | PostgreSQL extensions, geospatial search and indexing approach | OWNER APPROVED — standard PostgreSQL initially; optional property coordinates; add PostGIS only if demonstrated radius-search or distance-sorting requirements justify it. Exact indexing/query design remains OPEN |
| O-19 | Auth settings and provider sign-in method for hosted deployment | OPEN |
| O-20 | Data retention, account closure and privacy handling | PARTIALLY OWNER APPROVED — define verification evidence retention/deletion, including account closure and rejected/incomplete submissions, before production; exact periods and wider data-retention rules remain OPEN |



### Batch 8 — location directory, amenities and geographic search (OWNER APPROVED — 3 December 2026)

The owner approved all six Batch 8 recommendations. These decisions govern Phase 1 directory governance, listing location data and initial geographic-search architecture.

| Decision | Approved direction | Status |
|---|---|---|
| O-03a | Authorized administrators maintain the official Province → District → LLG → Ward directory. Providers select approved records and cannot create or edit administrative hierarchy records. | OWNER APPROVED |
| O-03b | Optional village, settlement, suburb or town names are separate locality/search labels, not administrative levels. | OWNER APPROVED |
| O-03c | Providers may request location corrections or report missing entries; only authorized administrators change the official directory. | OWNER APPROVED |
| O-03d | Property latitude/longitude are optional; listings remain possible without coordinates. | OWNER APPROVED |
| O-18a | Use standard PostgreSQL capabilities for initial location filtering and search. | OWNER APPROVED |
| O-18b | Consider PostGIS only when demonstrated radius-search or distance-sorting requirements justify the added complexity. | OWNER APPROVED |

**Amenities catalogue**

- Authorized administrators maintain the controlled amenities catalogue.
- Providers select from approved active amenities and cannot create arbitrary or duplicate catalogue entries.
- Providers may attach permitted amenities only to their own properties; public display follows the parent property's visibility.
- Initial amenity values, localization and the catalogue update workflow remain to be defined.

**Implementation boundaries and remaining details**

- The authoritative location dataset, data-import/matching process, coordinate validation/geocoding and detailed correction-request workflow remain OPEN.
- Exact search indexes and query design remain implementation details to be validated against actual query patterns.
- This approval is documentation-only. It does not authorize location-data imports, migrations, hosted database changes, bucket creation, deployment or merge.

## 17. Implementation sequence after owner approval

1. Resolve the open decisions needed for the database schema and security model.
2. Freeze the schema and permission matrix as the approved v1.0 baseline.
3. Implement core schema migrations.
4. Implement grants and RLS.
5. Implement Storage buckets and policies.
6. Implement trusted admin operations and audit behavior.
7. Run CityHaus-specific security and functional tests.
8. Update Issue #1 and PR #2 with evidence.
9. Owner reviews and merges the code.
10. Apply migrations to the intended hosted Supabase project only after separate explicit approval.

## 18. Change control

- This document is a reconstructed draft because the original approved specification could not be recovered.
- Owner-confirmed product decisions must not be changed by implementation agents.
- Proposed technical designs require explicit owner approval before they become binding where they materially affect privacy, authorization, product workflow or data retention.
- Any implementation deviation must be documented in the pull request.
- No hosted database action, production deployment, paid service, destructive action or main-branch merge is authorized by this document.

---

**End of reconstructed draft.**


## Owner approval record — Batch 9: authentication and administrator access (OWNER APPROVED — 4 December 2026)

The owner approved all six Batch 9 recommendations. These decisions establish the Phase 1 authentication and account-security direction. They do not authorize hosted configuration or implementation.

| Decision | Approved direction | Status |
|---|---|---|
| O-19a | Provider sign-in uses Supabase Auth email and password for both individual and business providers. Require email confirmation and provide secure email-based password recovery. Phone numbers remain provider contact details, not the Phase 1 sign-in factor. Defer phone OTP until a reliable, affordable SMS delivery option is confirmed. | OWNER APPROVED |
| O-19b | Public registration is limited to individual and business providers. Provider type is selected during registration and cannot be changed through ordinary profile editing. No guest/buyer accounts and no public administrator registration. | OWNER APPROVED |
| O-16a | Administrator access is granted and revoked only through trusted server-controlled operations. Use server-managed authorization (for example, protected Auth app metadata or an equivalently protected private role mapping); never trust client input or user-editable user metadata. Securely bootstrap the first administrator, audit administrator-access changes, and ensure revocation takes effect promptly, including session invalidation or an equivalent safeguard. | OWNER APPROVED |
| O-19c | Require multi-factor authentication for administrators before they can perform privileged administrative work. Prefer TOTP-based MFA to avoid an SMS dependency. Providers use ordinary authenticated access in Phase 1; stronger provider authentication may be considered later. | OWNER APPROVED |
| O-20a | Use Supabase's secure email recovery flow. Recovery and authentication responses must avoid disclosing whether an email address is registered. Providers may request account closure; related listings, enquiries, verification evidence and audit records must be handled under a defined retention and deletion/anonymization policy. Records that must be retained for security, legal or audit reasons must not be automatically erased. | OWNER APPROVED |
| O-19d | Apply sensible server-side rate limits to registration, sign-in and recovery; keep service-role credentials and secrets out of mobile clients; use secure session handling and sign-out/revocation; test unauthorized access, cross-provider isolation and privilege escalation. | OWNER APPROVED |

**Operational and implementation details still OPEN**

- Production email delivery requires a verified sending configuration and deliverability testing. SMTP/provider selection, quotas, cost and operational ownership must be assessed before hosted activation; no provider or paid service is approved by this decision.
- Exact administrator bootstrap procedure, protected role/claim implementation, MFA enforcement mechanism, session-revocation behavior and rate thresholds must be specified and tested.
- Account-closure workflow, retention periods, legal/privacy review and controlled deletion/anonymization rules remain OPEN under O-20.
- Supabase Auth settings, secrets, SMTP, MFA configuration and production settings have not been changed.

This Batch 9 approval is documentation-only. It does not authorize hosted Supabase Auth configuration, database migrations, production changes, deployment, paid services or merge of PR #2.


## Owner approval record — Batch 10: account lifecycle, privacy, retention and deletion (OWNER APPROVED — 9 December 2026)

The owner approved all six Batch 10 recommendations. These decisions establish the Phase 1 account-lifecycle and data-protection direction. They do not set arbitrary retention periods or authorize implementation.

| Decision | Approved direction | Status |
|---|---|---|
| O-20b | Provider account lifecycle states: `active`, `suspended`, `closure_pending`, and `closed`. Only trusted server-side operations/authorized administrators may set restricted lifecycle states. Providers may request closure but cannot self-assign administrative suspension. | OWNER APPROVED |
| O-20c | On confirmed closure, disable sign-in and revoke active sessions; deactivate and hide listings; stop routing new enquiries; preserve existing enquiries/responses only as justified by retention policy; restrict verification evidence and private records. Do not automatically transfer listings or enquiries. Reopening a closed account requires a controlled administrative process. | OWNER APPROVED |
| O-20d | Apply data minimization and purpose limitation: collect only necessary information; keep private account/contact data separate from public provider data; keep guest contacts/messages, verification documents, internal moderation notes and reporter identities private; exclude credentials, tokens, document contents and unnecessary personal data from logs; provide controlled correction of inaccurate provider information. | OWNER APPROVED |
| O-20e | Retain enquiry personal data only for legitimate operational, dispute-resolution, security or legal purposes. Restrict access to relevant providers and authorized administrators. When retention is no longer necessary, delete or anonymize personal information while retaining only justified non-personal operational records. Guest read-back tokens must be protected, revocable and subject to controlled expiry. | OWNER APPROVED |
| O-20f | Keep verification evidence private and retain it only as necessary for verification, review/appeal and applicable obligations; securely dispose of evidence when no longer justified while preserving a necessary verification outcome separately. Preserve important administrative audit events with minimal metadata, append-only controls and controlled archival/deletion; do not log sensitive contents. | OWNER APPROVED |
| O-17a | Use restrictive foreign-key deletion for enquiries, verification history and audit-sensitive records. Do not cascade-delete historical or security-sensitive records automatically. Use anonymization/pseudonymization where identity is no longer needed but a justified historical record must remain. | OWNER APPROVED |
| O-20g | Establish a documented retention schedule and review applicable Papua New Guinea legal/privacy obligations before commercial launch. Exact periods and legal interpretations must not be guessed; obtain appropriate legal/privacy review before setting them or implementing final deletion schedules. | OWNER APPROVED |

**Remaining open items**

- Exact retention periods for enquiries, verification evidence, reports, audit logs and closed accounts.
- Legal basis, applicable PNG requirements, privacy notice wording and any required user-request handling, subject to qualified review.
- Detailed deletion/anonymization procedures, backup expiry, archival controls and evidence of completed disposal.
- Exact closure confirmation, appeal/reopening and exceptional account-recovery procedures.
- This approval does not define a fixed number of days or years for any data category.

This Batch 10 approval is documentation-only. It does not authorize database migrations, hosted Supabase changes, production changes, deployment, paid services, destructive operations or merge of PR #2.


## 14. Batch 11 owner approval — schema and relationship baseline (OWNER APPROVED — 9 December 2026)

The owner approved the Batch 11 recommendation to retain the established 11 core tables, adopt the responsibilities and relationship baseline below, and use the integrity rules as the foundation for detailed schema design. This approval freezes the high-level table inventory and relationship direction; it does not claim that every candidate column, SQL type, nullability rule, constraint or index is already approved.

### 14.1 Frozen Phase 1 core-table inventory

1. `profiles` — Auth-linked private application account and account lifecycle.
2. `provider_profiles` — individual/business provider identity and deliberately public provider information.
3. `locations` — administrator-maintained Province → District → LLG → Ward directory.
4. `properties` — provider-owned accommodation offers, pricing, location, moderation and publication state.
5. `property_images` — metadata for public listing photographs in the dedicated public image bucket.
6. `amenities` — administrator-maintained controlled amenities catalogue.
7. `property_amenities` — property-to-amenity junction.
8. `reservation_requests` — anonymous guest enquiries, provider routing and provider response data; an enquiry is not a confirmed booking.
9. `verification_records` — private provider verification submissions, evidence references and trusted review outcomes.
10. `reports` — private reports targeting one property or one provider profile.
11. `admin_audit_logs` — protected append-only administrative event records.

No twelfth core table is authorized or required by this baseline. Supporting views, functions, triggers, indexes, constraints, policies and storage objects are supporting implementation elements, not additions to the core-table inventory.

### 14.2 Relationship baseline

| Source | Relationship | Target | Baseline rule |
|---|---|---|---|
| `profiles.id` | one-to-one identity link | `auth.users.id` | Application profile matches the Auth user UUID. |
| `provider_profiles.profile_id` | many-to-one FK with unique constraint | `profiles.id` | Enforce one provider profile per Auth-linked profile. |
| `properties.provider_profile_id` | many-to-one FK | `provider_profiles.id` | Every property has one owning provider. |
| `properties.location_id` | many-to-one FK | `locations.id` | Property selects an approved directory location; locality label remains separate. |
| `locations.parent_location_id` | self-referencing FK | `locations.id` | Represents the approved administrative hierarchy; valid level transitions must be constrained. |
| `property_images.property_id` | many-to-one FK | `properties.id` | Image metadata belongs to one property. |
| `property_amenities.property_id` | many-to-one FK | `properties.id` | Junction membership. |
| `property_amenities.amenity_id` | many-to-one FK | `amenities.id` | Junction membership; composite uniqueness on the pair. |
| `reservation_requests.property_id` | many-to-one FK | `properties.id` | Enquiry concerns one property. |
| `reservation_requests.provider_profile_id` | many-to-one FK | `provider_profiles.id` | Recipient is derived from property ownership and kept consistent with it. |
| `verification_records.provider_profile_id` | many-to-one FK | `provider_profiles.id` | Verification is provider-scoped; evidence remains private. |
| `reports.property_id` / `provider_profile_id` | exactly-one-target relationship | `properties.id` / `provider_profiles.id` | Exactly one target column is populated and validated. |
| `reports.reporter_profile_id` | nullable FK | `profiles.id` | Null supports anonymous reporting; reporter identity remains private. |
| `admin_audit_logs.actor_profile_id` | FK to trusted actor identity | `profiles.id` | Actor must be authorized by trusted server-side admin controls at event time. |

For audit targets, retain a typed target descriptor (target type plus target UUID) rather than adding nullable foreign keys to every possible target table. The audit event remains historically useful even if the target is later anonymized or removed under an approved retention process. Exact referential strategy and actor retention handling must be detailed before SQL.

### 14.3 Table responsibility and candidate field baseline

The following candidate field groups guide detailed design. They are not a final SQL migration; exact names and types remain subject to the constraints and open items in 14.4.

- **profiles:** Auth UUID primary key; account lifecycle state; private display/contact data; created/updated timestamps; optional closure lifecycle timestamps where justified.
- **provider_profiles:** UUID primary key; unique profile FK; immutable-through-normal-profile-edit provider type (`individual` or `business`); public display name and description; separately classified private business/legal identity and explicitly allowlisted public contact fields; timestamps. Do not duplicate verification status as a provider-editable field.
- **locations:** UUID primary key; name and controlled administrative level; parent FK; country identifier; active flag; optional directory coordinates only if validated and useful; timestamps. Locality/village/town labels on properties remain distinct from this administrative hierarchy.
- **properties:** UUID primary key; owner and location FKs; optional locality/address/coordinates; title and description; controlled accommodation category; PGK price amount and explicit pricing basis, with amount nullable for quote-on-request; capacity; independent moderation and publication states; trusted reviewer metadata and timestamps; created/updated timestamps. Public visibility is a derived eligibility rule, not a client-writable flag.
- **property_images:** UUID primary key; property FK; validated storage object path; alt text; display order; one-primary-image enforcement per property; created timestamp. No separate image moderation lifecycle in Phase 1.
- **amenities:** UUID primary key; unique stable slug; name/description; active flag; display order; timestamps.
- **property_amenities:** property and amenity FKs; composite primary key; creation timestamp.
- **reservation_requests:** UUID primary key; property and derived recipient-provider FKs; required guest name, at least one contact method, requested dates, guest count and message; approved enquiry status; provider response content and sender/time association; protected guest read-back token verifier, expiry and revocation metadata; timestamps. Phase 1 supports one current response representation unless a future approved requirement justifies response history or another table.
- **verification_records:** UUID primary key; provider FK; individual/business verification pathway; approved status; submission/review timestamps; trusted reviewer FK; provider-visible feedback; private internal notes; private evidence object references and metadata. Exact submission/document cardinality must be decided in detailed design without adding a core table.
- **reports:** UUID primary key; exactly one property/provider target; nullable authenticated reporter FK; optional reporter contact only where justified; reason code and optional explanation; approved report status; trusted reviewer and timestamps; private review notes.
- **admin_audit_logs:** UUID primary key; trusted actor identity; stable action identifier; typed target; timestamp; minimal non-sensitive context. Append-only behavior must be enforced at the database/trusted-service boundary.

### 14.4 Integrity and security rules adopted as baseline

- UUID identifiers, UTC timestamps, explicit foreign keys and least-privilege access.
- Unique provider profile per application profile; unique property/amenity pair; one primary property image at most per property; exactly one report target.
- Enquiry recipient must match the current owning provider of the referenced property when the enquiry is created; later property ownership changes are not an assumed workflow and must not silently reroute existing enquiries.
- Provider ownership checks derive from authenticated identity and trusted relationships, never client-supplied owner IDs.
- Public reads use restricted views or equivalent narrow interfaces. Private profile, enquiry, verification, report, moderation and audit fields are not exposed through broad anonymous table access.
- Public property eligibility requires approved moderation, active publication, an eligible provider and no suspension/block. Material changes and approved image-set changes follow the approved re-review/hide workflow.
- Administrator-only decisions and audit writes execute through trusted server-controlled operations. MFA is required for administrators before privileged work.
- Sensitive/history-bearing records use restrictive deletion. No automatic cascade may erase enquiries, verification history or audit-sensitive evidence. Any cascade must be narrowly justified and documented.
- Anonymous enquiry/report submission is validated and rate-limited server-side. Guest read-back credentials are high-entropy, protected, expiring and revocable.
- Public listing images and private verification evidence use separate storage boundaries with the previously approved limits and access controls.
- Data minimization, purpose limitation, retention review and controlled deletion/anonymization apply across all records. Exact retention periods are not guessed.

### 14.5 Detailed design items still open — not a reason to expand table inventory

Before producing migrations, complete and review: exact SQL data types/nullability/defaults; status storage strategy; category and pricing constraints; date semantics and guest-count bounds; coordinate validation; location directory source/import; amenity seed values; precise public provider-field allowlist; verification submission/document cardinality; enquiry response editing and token lifecycle; report contact/abuse controls; administrator role mapping/bootstrap and MFA/session revocation implementation; FK delete/update actions; indexes; storage cleanup and trusted file-content validation; SMTP provider/configuration; privacy notice, applicable PNG legal review, retention periods, backup expiry and disposal evidence.

Batch 10's account lifecycle, privacy and retention approval is the current owner-approved direction and supersedes any earlier statement that O-20 was only partially approved. It does not approve guessed retention periods or legal interpretations.

### 14.6 Approval boundary

Batch 11 approval authorizes this documentation baseline and preparation of a detailed schema/security review. It does **not** authorize SQL migrations, RLS/grant implementation, hosted Supabase changes, Storage bucket/policy creation, Auth configuration changes, deployment, paid services, destructive operations, production launch or PR #2 merge. Each such implementation or release gate remains subject to its own review and explicit owner authorization.


---

# Consolidated owner-approved schema baseline — Batches 11–13

**Approval status:** OWNER APPROVED — 10 December 2026  
**Authority:** This section supplements and supersedes earlier OPEN/PROPOSED statements where expressly resolved below. It does not claim that the lost original specification was recovered. It is the authoritative retained reconstruction of the approved Phase 1 baseline.

## A. Frozen core schema and technical foundation

The owner confirms the 11-table inventory and relationship baseline in Batch 11. No additional core table is authorized:

1. `profiles`
2. `provider_profiles`
3. `locations`
4. `properties`
5. `property_images`
6. `amenities`
7. `property_amenities`
8. `reservation_requests`
9. `verification_records`
10. `reports`
11. `admin_audit_logs`

Supporting views, functions, triggers, indexes, constraints, policies, storage objects and migration metadata do not expand the core inventory.

Batch 12 technical recommendations are approved: UUID identifiers; UTC timestamps; PostgreSQL CHECK constraints for controlled states; explicit foreign keys; restrictive deletion for history/security-sensitive records; reviewed indexes; narrow public projections; explicit grants and RLS; trusted ownership derivation; protected anonymous-write operations; hashed guest-token verifiers; protected administrator authorization and MFA; private verification evidence; and CityHaus-specific negative/positive security tests.

The detailed candidate column/type matrix and security requirements in the approved Batch 12 review are part of this baseline. They must be reconciled into migration-ready definitions and tested; they are not themselves executed SQL.

## B. Batch 13 owner-approved policy decisions

The owner approved all twelve Batch 13 recommendations on 10 December 2026:

1. **Public provider fields:** Public display name, provider type label, public description, and only contact channels explicitly enabled by the provider (phone, email and/or WhatsApp). Each channel is independently opt-in and revocable. Legal identity, private account/contact details, verification evidence, reviewer notes and personal address remain private.
2. **Public listing eligibility:** Property moderation must be approved; publication active; provider account active; authoritative provider verification outcome verified; and no administrative hold/suspension may apply. The public read interface enforces every condition.
3. **Re-verification:** A pending re-submission does not silently erase a still-valid verified outcome. An administrator may explicitly suspend eligibility if evidence is stale, disputed or unsafe. The current authoritative verification outcome and effective date must be deterministic.
4. **Non-material edits:** Only availability notes, check-in/check-out instructions and operational contact instructions are eligible for no-review edits. All other fields default to material, including title, description, category, location/locality, pricing/basis, capacity, core amenities and all images. Material edits hide the listing pending re-review.
5. **Anonymous write boundary:** Anonymous enquiry/report submission and guest-token issuance occur only through a trusted server-side function/boundary. It validates input, derives the provider from property ownership, applies rate limits and bot checks, and never exposes service-role credentials. No direct anonymous INSERT/UPDATE grants on core tables.
6. **Location source:** The official PNG NSO administrative hierarchy is the preferred source, conditional on verifying dataset currency, coverage, identifiers and reuse terms. If a suitable dataset is unavailable, use a small administrator-curated directory with recorded provenance. Do not invent or bulk-import unverified records.
7. **Administrator bootstrap:** One-time owner-controlled bootstrap through a private server-side operation using a short-lived secret supplied outside the client and never committed. Record an audit event, immediately retire the bootstrap path, and require TOTP MFA before privileged operations.
8. **Retention:** Do not guess retention periods. Approve category-specific periods only after qualified PNG legal/privacy review. This remains a pre-commercial-launch gate; no premature automatic deletion schedule is authorized.
9. **Guest token:** Use a high-entropy random token, return it once, store only a cryptographic verifier/hash, enforce expiry and revocation, never log the token, and do not use predictable enquiry IDs as credentials. No insecure email/phone lookup recovery in Phase 1.
10. **Enquiry response:** Keep one current provider response on the enquiry record. Provider may edit/replace it while open, preserving sender and last-updated time. Provider transitions are limited to new → viewed → responded → closed; spam is reserved for trusted abuse/admin handling. Administrator intervention is audited.
11. **Admin authorization:** Choose one authoritative private role mapping or protected server-managed claim at implementation. Re-check administrator authorization and MFA assurance server-side for each privileged action; audit actions, atomically with the action where feasible.
12. **Amenities:** Begin with a small reviewed PNG accommodation amenities catalogue; stable slugs, admin-only maintenance, providers select active entries only. No unreviewed bulk import.

## C. Public listing and enquiry invariants

Public listing eligibility is a backend-enforced conjunction of the five requirements in B.2. A client-side visibility filter is not sufficient.

An enquiry is a request for provider contact, not a confirmed booking. It does not lock availability, guarantee dates, take payment or create a booking. The recipient provider is derived from the property owner at submission time. No Phase 1 ownership-transfer workflow is assumed; existing enquiries are not silently rerouted.

## D. Release gates and unresolved operational evidence

The following are deliberately not assigned invented values or mechanisms and remain blockers for the affected release activities:

- Exact retention periods, legal basis, privacy notice and controlled deletion/anonymization schedule after qualified PNG legal/privacy review.
- Validation of the NSO dataset's availability, currency, coverage, identifiers and reuse terms; provenance-recorded admin-curated fallback if unsuitable.
- Production SMTP/email sender, deliverability, ownership, quotas and cost; no paid service is approved.
- Exact trusted runtime/Edge Function deployment and secret-management design, to be tested before hosted configuration.
- Exact Supabase Auth MFA enforcement/session revocation mechanics and administrator recovery/bootstrap operational runbook.
- Account closure, appeals/reopening and exceptional recovery details.
- Commercial launch licensing clearance for inherited code and assets.
- Final migration-level choices requiring concrete validation: monetary precision, date/time semantics, guest-count bounds, exact verification submission/document cardinality, deterministic current-verification selection/expiry, detailed FK update/delete actions, index/query plan and storage cleanup process.

Retention policy approval is a pre-commercial-launch gate. It must not be converted into arbitrary database defaults or deletion jobs merely to complete the schema.

## E. Implementation and release authorization boundary

This consolidated specification approval is documentation approval only. It does not authorize writing/applying SQL migrations, implementing RLS/grants or Storage policies, creating buckets, configuring hosted Auth/SMTP, selecting/modifying a hosted Supabase project, deployment, paid services, destructive operations, commercial launch or merging this draft PR.

Before implementation, prepare migration-ready definitions and CityHaus-specific tests in a separate reviewable implementation PR. The owner must explicitly authorize implementation. Hosted migrations and production deployment require separate explicit approvals and a reviewed backup/rollback plan.

