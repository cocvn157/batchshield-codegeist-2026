---
name: batchshield-capa-gate
description: Regulatory lot-release evaluation, 4-tier recall lineage tracing, Teamwork Graph Separation-of-Duties verification, and 21 CFR Part 11 electronic attestation workflow for BatchShield QA.
---

# BatchShield CAPA & Lot Release Gate Skill

Use this skill whenever evaluating manufacturing batch readiness, investigating supplier contamination or cold-chain excursions, or recording 21 CFR Part 11 electronic QA attestations.

## Regulatory Gate Standard (100 Points)

1. **Open CAPAs & Deviations (`25 pts`)**: Evaluates critical, major, and minor open CAPA issues linked to the lot. Any critical open CAPA blocks `LOT_APPROVED`.
2. **Confluence SOP & Batch Record Traceability (`20 pts`)**: Verifies all governing Confluence SOPs are approved, current in revision, and linked to the electronic Batch Record (eBR).
3. **Supplier Lot Quarantine & Containment (`20 pts`)**: Checks upstream supplier lot quarantine state, Certificate of Analysis (CoA) verification, and physical containment coverage.
4. **Cleanroom & Calibration Evidence (`15 pts`)**: Confirms ISO cleanroom particulate/microbial qualification, cold-chain telemetry integrity, and calibration certificates within SLA.
5. **Teamwork Graph Dual-Signatory Separation-of-Duties (`10 pts`)**: Strictly enforces that the QA Approver (`qaApproverId`) is NOT the Deviation Owner (`deviationOwnerId`). Self-approval scores `0/10` and permanently blocks `LOT_APPROVED`.
6. **21 CFR Part 11 Electronic Audit Trail & SLA (`10 pts`)**: Verifies SHA-256 hash-chain integrity of prior attestations and CAPA closure SLA compliance.

## Tool Execution Order

1. Call `evaluate-lot-release` with `lotOrIssueKey` to retrieve the deterministic 6-gate breakdown and SoD status.
2. Call `trace-supplier-lot-impact` to map 4-tier downstream exposure from Supplier Lot -> Sub-Assembly -> Finished Lot -> Hospital/Clinic Shipments.
3. Call `audit-plant-deviations` when comparing plant-wide recall priorities across lots.
4. Only call `record-qa-esign-attestation` when explicitly instructed by an authorized QA reviewer whose `signerId` differs from the deviation owner.
