# Devpost Submission — BatchShield QA

- **Hackathon:** Atlassian Codegeist 2026
- **Primary Track:** **Track 3 — Apps for Specialized Industries** (`$15,000` 1st / `$8,000` 2nd / `$5,000` 3rd)
- **Bonus Categories Targeted:** **Best Rovo Agent / Skill**, **Best Atlassian MCP Integration**, **Best Teamwork Graph Integration** (`$1,500` bonuses)
- **Submission Deadline:** Dec 23, 2026 (`03:00` ICT / VN)

## Inspiration & Problem

Quality assurance teams in FDA 21 CFR 820 / 211 MedTech, Biologics Pharma, and IATF 16949 EV Automotive plants track CAPAs in Jira, SOPs in Confluence, and approvals across distributed teams—yet still reconcile batch release checklists and recall exposure in error-prone spreadsheets. A single unverified supplier lot or self-approved deviation can trigger a Class I recall.

## What BatchShield QA Does

1. **6-Gate Deterministic Lot Release Engine (`100 pts`):** Scores Open CAPAs (`25`), Confluence SOP & eBR Traceability (`20`), Supplier Quarantine & Containment (`20`), Cleanroom & Calibration Evidence (`15`), Teamwork Graph Dual-Signatory Separation-of-Duties (`10`), and 21 CFR Part 11 Electronic Audit Trail & SLA (`10`).
2. **Teamwork Graph Dual-Signatory Separation-of-Duties:** Strictly verifies `qaApprover.accountId !== deviationOwner.accountId` across Jira/Teamwork Graph nodes (`read:graph:user:atlassian`, `read:graph:team:atlassian`), blocking `LOT_APPROVED` on self-approval attempts.
3. **4-Tier Recall Lineage Graph (Cycle-Safe BFS):** Traces **Supplier Lot -> Sub-Assembly -> Finished Lot -> Hospital/Clinic Shipments** to calculate exposed units, containment `%`, and Recall SLA tier (`CLASS_I_24H`, `CLASS_II_72H`).
4. **Immutable CAPA & Quarantine What-If Simulator:** Lets QA leads simulate closing CAPAs, quarantining suspect supplier lots, approving Confluence SOPs, and reassigning an independent QA approver in real time.
5. **21 CFR Part 11 SHA-256 Hash-Chained Ledger & Quality Packet Export:** Pure-TypeScript FIPS 180-4 SHA-256 hash chain stored in Forge KVS (`@forge/kvs`) with live tamper verification drill and 1-click Markdown + Jira ADF v1 export.
6. **Rovo Agent, Rovo Skill & Atlassian MCP Server:** Exposes `evaluate-lot-release`, `trace-supplier-lot-impact`, `audit-plant-deviations`, and `record-qa-esign-attestation` with grounded 5-step reasoning traces.

## Deployment to Shared 90-Day Atlassian Developer Site

Use the same authenticated Atlassian Forge CLI and 90-day Atlassian developer site used for `ShipGuard AI` (no duplicate site provisioning required):

```powershell
# 1. Build Custom UI & verify manifest/tests locally
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run validate:manifest

# 2. Register BatchShield QA as a separate Forge App ID (updates manifest.yml app.id)
forge register "BatchShield QA"

# 3. Deploy nodejs22.x backend + Custom UI bundle to Forge development/production
forge deploy -e development

# 4. Install onto your existing 90-day Atlassian developer site (Jira + Confluence)
forge install -e development --site <your-dev-site>.atlassian.net --product jira
forge install -e development --site <your-dev-site>.atlassian.net --product confluence
```

## Standalone Demo Verification

When opened outside a Jira Forge iframe (or on GitHub Pages using `static/dist/`), BatchShield QA automatically boots its deterministic TypeScript engine with 4 industry fixtures (`LOT-MED-409`, `LOT-PHM-218`, `LOT-AUTO-771`, `LOT-MED-512`) so judges can evaluate every gate, lineage graph, What-If toggle, MCP trace, and tamper drill without setup friction.

## Links
- **GitHub Repository:** https://github.com/cocvn157/batchshield-codegeist-2026
- **Live Interactive Demo (GitHub Pages):** https://cocvn157.github.io/batchshield-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/batchshield-codegeist-2026@596a1fb9079492377bd299feec100a200df6a278/batchshield-qa-demo.mp4
