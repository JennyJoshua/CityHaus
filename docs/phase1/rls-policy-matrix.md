# RLS policy matrix (TEMPLATE — not an implemented policy set)

Legend: **REQ-DENY** = denial required by the handover/Issue #1; **REQ-ALLOW(cond)** = access required, exact predicate still undecided; **UNDECIDED** = owner/spec decision needed. No cell is a policy; nothing here is applied.

| Table | Op | Anonymous | Provider A (own rows) | Provider A on B | Administrator |
|---|---|---|---|---|---|
| profiles | SELECT | UNDECIDED | REQ-ALLOW(own) | REQ-DENY | UNDECIDED |
| profiles | INSERT/UPDATE/DELETE | UNDECIDED | UNDECIDED (role/admin fields REQ-DENY) | REQ-DENY | UNDECIDED |
| provider_profiles | SELECT | public fields only; list = D-PUBLIC-01 | own, full | public fields only | UNDECIDED |
| provider_profiles | INSERT/UPDATE/DELETE | UNDECIDED | own; verification fields REQ-DENY | REQ-DENY | UNDECIDED |
| locations | SELECT/writes | UNDECIDED | UNDECIDED | UNDECIDED | UNDECIDED |
| properties | SELECT | approved + active only; deny draft/rejected/suspended/archived | own, any state | public listings only | UNDECIDED |
| properties | INSERT | REQ-DENY | own | REQ-DENY | UNDECIDED |
| properties | UPDATE | REQ-DENY | own; ownership + moderation status REQ-DENY | REQ-DENY | UNDECIDED |
| properties | DELETE | REQ-DENY | UNDECIDED | REQ-DENY | UNDECIDED |
| property_images | SELECT | only for public properties | own | public only | UNDECIDED |
| property_images | writes | REQ-DENY | own | REQ-DENY | UNDECIDED |
| amenities | all | UNDECIDED | UNDECIDED | UNDECIDED | UNDECIDED |
| property_amenities | SELECT | public properties only | own | public only | UNDECIDED |
| property_amenities | writes | REQ-DENY | own | REQ-DENY | UNDECIDED |
| reservation_requests | INSERT | submit only; fields D-ENQ-01 | UNDECIDED | UNDECIDED | UNDECIDED |
| reservation_requests | SELECT | guest read-back UNDECIDED | enquiries on own properties | REQ-DENY | UNDECIDED |
| reservation_requests | UPDATE/DELETE | REQ-DENY | response workflow UNDECIDED | REQ-DENY | UNDECIDED |
| verification_records | SELECT | REQ-DENY | provider visibility UNDECIDED | REQ-DENY | UNDECIDED |
| verification_records | writes | REQ-DENY | provider writes/status UNDECIDED | REQ-DENY | UNDECIDED |
| reports | all | UNDECIDED | UNDECIDED | UNDECIDED | UNDECIDED |
| admin_audit_logs | all | UNDECIDED | UNDECIDED | UNDECIDED | UNDECIDED |
| storage: property images | all | UNDECIDED | UNDECIDED | UNDECIDED | UNDECIDED |
| storage: verification docs | read | REQ-DENY | UNDECIDED | REQ-DENY | UNDECIDED |

"Inferred" denials from guest/no-account rules are not literal spec requirements and need confirmation before implementation.


---

## Owner-approved policy baseline — Batches 11–13 (10 December 2026)

The table above is a historical preparation template, not an implemented policy set. Its `UNDECIDED` labels are superseded at the product-policy level by the approved consolidated specification. Exact SQL predicates/grants must be designed and tested against the final schema before implementation.

### Public/anonymous boundary

- Anonymous SELECT is limited to deliberately narrow public listing/provider projections and approved public property images. Public listing eligibility requires approved moderation, active publication, active provider account, verified authoritative provider outcome and no administrative hold.
- Provider contact fields are public only when explicitly enabled by the provider: phone, email and/or WhatsApp independently. Legal identity, private account/contact fields, guest data, reports, verification records/evidence, reviewer notes and audit logs remain private.
- Anonymous users do not receive direct INSERT/UPDATE/DELETE grants on core tables. Enquiry and report submission plus guest-token issuance are performed through a trusted server-side operation with validation, ownership derivation, rate limits and bot controls.
- Guest enquiry read-back requires the original high-entropy token; only a verifier/hash is stored. The token is expiring, revocable and never logged.

### Provider boundary

- Provider reads/writes are scoped to the authenticated provider's own account and owned properties/enquiries. Provider A must never read or mutate Provider B's private records.
- Providers cannot set provider verification outcomes, administrator roles, moderation state, ownership IDs, trusted reviewer fields or audit data.
- Provider listing edits use the explicit non-material allowlist only (availability notes, check-in/check-out instructions, operational contact instructions). All other fields are material and trigger hide/re-review.
- A pending re-verification submission does not automatically revoke a still-valid verified outcome; administrator eligibility holds/suspension are trusted operations.

### Administrator and storage boundary

- Administrator authorization is server-managed, never user-editable metadata. One authoritative private mapping or protected server claim is selected at implementation; every privileged operation re-checks authorization and MFA assurance server-side.
- Initial admin bootstrap is one-time, owner-controlled, short-lived, audited and immediately retired. TOTP MFA is required before privileged work.
- Public `property-images` and private `verification-evidence` storage remain separate. Verification evidence is never public; owner/reviewer access follows the approved private access model.
- Audit events are protected from ordinary client/admin modification; privileged actions are attributable and auditable.

### Test requirements before implementation can be accepted

Test anonymous visitor, Provider A, Provider B, cross-provider denial, administrator without MFA, administrator with valid MFA, forged user metadata, revoked administrator/session, direct anonymous table writes, guest-token expiry/revocation, storage cross-provider access, public listing eligibility changes, material-edit hiding and audit integrity. No result is passed until exercised against actual CityHaus tables and trusted functions.
