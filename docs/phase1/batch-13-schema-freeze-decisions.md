# CityHaus Batch 13 — Final Schema Freeze and Outstanding Decisions

**Status:** OWNER APPROVED — Batch 13 recommendations approved 10 December 2026  
**Date:** 9 December 2026  
**Base:** `main` at `31e0ab17b1b8b6a14eec65d7c61b13d24bc1124d`  
**Scope:** Documentation and schema-freeze recommendations only

## 1. Purpose and authority

Batch 13 reconciles the approved Batch 1–12 decisions and proposes explicit resolutions for the remaining product-policy and operational choices needed before a final Phase 1 schema can be frozen.

This document records the owner-approved Batch 13 resolutions and is an authoritative addendum to the reconstructed Database and Backend Specification v1.0. The final consolidated specification remains in PR #2 until reconciliation is complete. No SQL, migrations, RLS/grants, Storage policies, Auth configuration, hosted Supabase changes, deployment, paid service, destructive operation or merge of PR #2 is authorized by this document.

The 11-table inventory and high-level relationships approved in Batch 11, plus the technical direction approved in Batch 12, remain unchanged.

## 2. Reconciled baseline — no reopening

The following are treated as settled and are not reopened by Batch 13:

- National PNG marketplace; direct enquiry model; public browsing without guest accounts; provider registration only; Phase 1 PGK; no payments or guaranteed bookings.
- Exactly 11 core tables and the Batch 11 relationship baseline.
- Province → District → LLG → Ward administrative hierarchy; separate optional locality label.
- Ten approved accommodation categories; approved pricing bases; one independently enquirable offer per listing.
- Separate moderation and publication states; material edits and approved image-set changes trigger hide/re-review.
- Public `property-images` bucket limits and private `verification-evidence` bucket limits already approved in earlier batches.
- Enquiry, report, verification, administrator MFA, account lifecycle, privacy and retention principles already approved.
- UUIDs, UTC timestamps, explicit foreign keys, restrictive deletion, restricted public read interfaces, trusted ownership checks, server-managed admin authorization, least privilege and behavioral security tests.

## 3. Remaining decisions — recommended resolutions

The table below records the owner-approved Phase 1 product defaults and separates matters that still require evidence or qualified review.

| ID | Outstanding decision | Batch 13 recommendation | Why |
|---|---|---|---|
| B13-01 | Public provider-field allowlist | Public display name, provider type label (individual/business), public description, and only contact methods the provider explicitly enables (phone, email, WhatsApp). No legal name, private email/phone, account identity, verification evidence/status details, reviewer notes or personal address. Each contact channel is opt-in and independently revocable. | Supports direct contact without treating private account data as public. |
| B13-02 | Provider eligibility for public listings | Require provider account state = active and verification outcome = verified, in addition to property moderation = approved and publication = active. Do not expose draft/pending/rejected/expired providers' listings. | A clear, conservative trust rule; avoids ambiguous partially verified publication. |
| B13-03 | Re-verification while currently verified | Permit a new submission when required by an administrator or renewal policy. A pending re-submission does not silently erase a still-valid verified outcome. An administrator may separately suspend provider eligibility where evidence is stale, disputed or unsafe. The authoritative outcome and effective date must be explicit. | Avoids accidental loss of status while preserving administrative control. |
| B13-04 | Non-material property edits | Limit no-review edits to operational fields that do not change the advertised offer: availability notes, check-in/check-out instructions and operational contact instructions. Title, description, category, location/locality, pricing/basis, capacity, core amenities and all images are material and require re-review. | A narrow, testable allowlist reduces moderation bypass. |
| B13-05 | Anonymous enquiry/report endpoint boundary | Use a server-side Supabase Edge Function (or equivalent trusted server boundary) for anonymous submission and guest-token issuance. It validates all fields, resolves property ownership itself, rate-limits, applies honeypot/bot checks, and never exposes service-role credentials to clients. No direct anonymous INSERT/UPDATE grants on core tables. | Centralizes abuse controls and trusted recipient derivation. |
| B13-06 | Location source and data import | Treat the official PNG NSO administrative hierarchy as the preferred source of truth, subject to confirming a usable, current dataset and reuse terms. Import only Province/District/LLG/Ward records after source, coverage, identifiers, update date and licence/reuse terms are checked. If no suitable dataset is available, begin with a small admin-curated directory and record provenance. | Avoids inventing geographic records or depending on an unverified dataset. |
| B13-07 | First administrator bootstrap | One-time, owner-controlled bootstrap through a private server-side operation with a short-lived secret supplied outside the client and never committed to Git. It creates/grants the initial administrator, writes an audit event, disables/retires the bootstrap path immediately, then requires TOTP MFA before privileged operations. No public registration, email-domain shortcut or client role claim. | Prevents self-promotion and avoids a permanent bootstrap backdoor. |
| B13-08 | Retention periods | Do not assign arbitrary day/year values in schema. Before commercial launch, approve a category-by-category schedule for enquiries, reports, verification evidence, audit events, closed accounts and backups after PNG legal/privacy review. Implement retention as controlled operational jobs only after approval. | The existing owner decision explicitly prohibits guessing legal periods. |
| B13-09 | Anonymous guest token lifecycle | Generate a high-entropy random token once; store only a cryptographic verifier/hash; return it once to the guest; enforce expiry and revocation; never log it. Do not use a predictable enquiry UUID as a credential. Token recovery should require the guest's original token; no insecure email/phone lookup in Phase 1. | Minimizes exposure and avoids introducing an unapproved recovery channel. |
| B13-10 | Provider response editing and enquiry transitions | Keep one current response on the enquiry row as approved in Batch 12. Provider may replace/edit its current response while enquiry remains open; preserve sender and last-updated timestamp. Permit provider status changes only among new → viewed → responded → closed, with spam reserved to trusted abuse/admin operation; admin may correct/close with audit. | Keeps the approved 11-table model while defining simple, enforceable transitions. |
| B13-11 | Admin operation boundary | Use a private role mapping or protected server-managed claim; select one authoritative source during implementation. Every privileged action must re-check admin authorization and MFA assurance server-side and write an audit event atomically with the action where possible. | Avoids conflicting authorization sources and stale client claims. |
| B13-12 | Amenity seed catalogue | Start with a small reviewed PNG accommodation amenity list; each amenity has a stable slug and active flag. Admin-only maintenance; providers select only active entries. No unreviewed mass import. | Keeps the catalogue controlled and maintainable. |

## 4. Detailed schema freeze rules proposed

The following rules are owner-approved and binding for Phase 1:

### 4.1 Public listing eligibility

A property is publicly discoverable only when all conditions are true:

1. Property moderation state is `approved`.
2. Property publication state is `active`.
3. Owning provider account is `active`.
4. Owning provider's authoritative verification outcome is `verified`.
5. No administrator suspension/block or other eligibility hold applies.

The public read interface must enforce this rule; hiding a listing only in the application UI is insufficient.

### 4.2 Material versus non-material edits

The database/trusted backend must implement an explicit field allowlist. Default-deny is the rule: a field not expressly listed as non-material is treated as material. Material changes atomically hide the listing pending administrator re-review. The previously approved content is not retained as a public snapshot in Phase 1.

### 4.3 Enquiry semantics

An enquiry is a request for provider contact, not a reservation confirmation. It does not lock availability, guarantee the dates, take payment or create a booking. The provider recipient is derived from the property's owner at submission time. Ownership changes are not a Phase 1 transfer workflow; existing enquiries retain their original recipient.

### 4.4 Verification semantics

A provider's public eligibility uses the authoritative verification outcome, not the existence of any historical verified row. The schema must distinguish current authoritative outcome from historical submissions without adding a core table. The exact selection rule (effective record and expiry) must be encoded unambiguously and tested before migrations.

### 4.5 Storage and data lifecycle

Property images remain public listing photographs only. Verification evidence remains private. Database row deletion must not be used as a shortcut for object cleanup. Storage cleanup, retention, backup expiry and disposal evidence require controlled, auditable jobs after retention policy approval.

## 5. Items not safely resolvable by technical recommendation alone

The following remain release gates even if the product defaults above are approved:

- Exact retention durations and legal basis for each data class; PNG legal/privacy review and privacy notice.
- Confirmation of the NSO source dataset's currentness, completeness, identifiers and reuse terms.
- Production SMTP/email sender selection, ownership, deliverability, quotas and cost. No paid provider is approved.
- Exact Supabase Edge Function/runtime deployment boundary and operational secret management, tested locally before hosted configuration.
- Exact Supabase Auth MFA enforcement and session revocation mechanics for the chosen configuration.
- Account closure, appeals/reopening and exceptional recovery details.
- Commercial launch licensing clearance for inherited code and assets, already identified in the project specification.

No production launch should be inferred from schema approval.

## 6. Reconciliation findings and PR #2 handling

PR #2 remains a draft and contains a reconstructed 922-line specification plus preparation files. The PR description correctly says the original approved specification was not recovered and the reconstruction is not yet an approved replacement.

The branch also contains an older handover document whose heading says "Authorized for implementation", while its boundary section prohibits hosted changes and says not to merge. This is stale/ambiguous wording and must be corrected during PR #2 reconciliation; it must not be read as overriding the later owner approval boundaries.

Recommendation:
1. Keep PR #2 open and draft.
2. After the owner approves Batch 13 decisions, reconcile its reconstructed specification with the approved Batch 12 review and this decision record.
3. Correct stale authorization wording and duplicate/contradictory status statements.
4. Produce one final schema-freeze specification and explicit implementation checklist.
5. Request a separate implementation authorization before any SQL/RLS/Storage/Auth implementation.
6. Keep hosted Supabase migration and production deployment as separate explicit approvals.

## 7. Acceptance criteria for final schema freeze

The schema is ready for a final v1.0 freeze only when:

- Owner-approved public provider field allowlist and listing eligibility are explicit.
- Verified-provider re-submission and authoritative outcome rules are explicit.
- Non-material property edit allowlist and moderation transitions are explicit.
- Anonymous submission endpoint boundary and guest-token lifecycle are explicit.
- Location source/provenance approach is recorded.
- Admin bootstrap, authorization source, MFA and revocation requirements are testable.
- Exact SQL types, nullability, defaults, CHECK constraints, FK actions and indexes are reviewed against all approved rules.
- Verification submission/evidence cardinality and current-record selection are deterministic.
- Enquiry response and status transition semantics are deterministic.
- Retention schedule is either approved for implementation or explicitly marked as a commercial-launch blocker with no premature deletion job.
- No change expands the approved 11 core tables.

## 8. Owner approval record — Batch 13 (10 December 2026)

The owner explicitly approved all 12 Batch 13 recommendations. These decisions are documentation-approved and may be incorporated into the consolidated Phase 1 schema specification:

- Public provider field allowlist with independently opt-in/revocable contact channels; private identity/contact data and verification internals excluded from public output.
- Public listing eligibility requires approved moderation, active publication, active provider account, verified authoritative provider outcome and no administrative hold.
- Pending re-verification does not silently revoke a still-valid verified outcome; administrators retain explicit suspension authority.
- Narrow non-material edit allowlist; all other unlisted fields default to material and require re-review.
- Anonymous enquiry/report writes and guest-token issuance occur only through a trusted server-side boundary; no direct anonymous table writes.
- PNG NSO administrative hierarchy is the preferred location source, conditional on validating dataset currency, coverage, identifiers and reuse terms; otherwise use a provenance-recorded admin-curated directory.
- One-time owner-controlled administrator bootstrap, short-lived secret, immediate retirement, audit event and TOTP MFA before privileged work.
- No guessed retention periods; approved schedule and qualified PNG legal/privacy review remain pre-commercial-launch gates.
- High-entropy guest token, verifier/hash stored only, one-time return, expiry/revocation, no logging and no insecure recovery channel.
- One current enquiry response; defined provider/admin transition boundaries and audit for administrative intervention.
- Server-side re-check of administrator authorization and MFA assurance for each privileged operation, with auditable actions.
- Small reviewed admin-managed amenities seed catalogue with stable slugs.

These approvals do not waive the outstanding evidence/release gates in Section 5, particularly retention periods/legal review, location dataset validation, SMTP selection, runtime/secret-management design, Auth MFA/session-revocation verification, account recovery details and licensing clearance.

## 9. Approval boundary

This Batch 13 document records approved product and technical policy decisions. It does not authorize SQL migrations, RLS/grant implementation, Storage bucket/policy creation, hosted Supabase changes, Auth/SMTP configuration, deployment, paid services, destructive operations, commercial launch or merging PR #2.

