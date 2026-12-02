# BatchShield QA

Regulated lot-release compliance, 4-tier supplier-to-hospital recall lineage, Teamwork Graph dual-signatory Separation-of-Duties, Rovo/MCP Regulatory Co-Pilot, and 21 CFR Part 11 SHA-256 electronic signoff ledger built on **Atlassian Forge (`nodejs22.x`)** for **Atlassian Codegeist 2026 — Track 3 (`Apps for Specialized Industries`)**.

## Architecture

- **Forge Manifest (`manifest.yml`, `nodejs22.x`):**
  - `jira:issuePanel` (`BatchShield Lot & CAPA Gate`)
  - `jira:projectPage` (`Plant Quality & Recall Command Center`)
  - `rovo:agent` (`BatchShield QA Co-Pilot`) + `rovo:skill` (`skills/batchshield-capa-gate/SKILL.md`)
  - `rovo:mcp` (`BatchShield Regulatory MCP`) + 4 `action` modules (`evaluate-lot-release`, `trace-supplier-lot-impact`, `audit-plant-deviations`, `record-qa-esign-attestation`)
  - 5 `function` handlers backed by `@forge/api`, `@forge/resolver`, and `@forge/kvs` with deterministic standalone fallback.
- **Deterministic Regulatory Engine (`src/engine/`):**
  - `complianceGates.ts`: 6 weighted gates (`100 pts`) covering Open CAPAs (`25`), Confluence SOP & eBR Traceability (`20`), Supplier Lot Quarantine & Containment (`20`), Cleanroom & Calibration (`15`), Teamwork Graph Dual-Signatory Separation-of-Duties (`10` — strictly enforcing `qaApproverId !== deviationOwnerId`), and 21 CFR Part 11 Audit Trail & SLA (`10`).
  - `lotLineage.ts`: Cycle-safe 4-tier BFS traversal (`Supplier Lot -> Sub-Assembly -> Finished Lot -> Hospital/Clinic Shipments`) computing exposed units, containment `%`, and Recall SLA tier (`CLASS_I_24H`, `CLASS_II_72H`, `CONTAINED_INTERNAL`, `NONE`).
  - `capaWhatIf.ts`: Immutable CAPA & Quarantine What-If simulator recomputing all 6 gates, containment deltas, and SoD resolution without mutating fixtures.
  - `auditLedger.ts`: Pure-TypeScript FIPS 180-4 SHA-256 hash-chained electronic signoff ledger, live tamper detection, and 1-click Markdown + Atlassian Jira ADF v1 Quality Packet export.
  - `mcpWorkbench.ts`: Interactive 4-tool Rovo/MCP dispatcher returning grounded 5-step regulatory reasoning traces.
- **Daylight Clinical Custom UI (`static/src/` -> `static/dist/` via `esbuild`):**
  - 4 domain fixtures (`LOT-MED-409`, `LOT-PHM-218`, `LOT-AUTO-771`, `LOT-MED-512`), 3 operational views (`Lot Release & What-If`, `Recall Lineage Graph`, `Plant Radar, MCP & 21 CFR Ledger`).

## Verification Commands

```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run validate:manifest
```

## Live Links
- **GitHub Repository:** https://github.com/cocvn157/batchshield-codegeist-2026
- **Live Standalone App (GitHub Pages):** https://cocvn157.github.io/batchshield-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/batchshield-codegeist-2026@596a1fb9079492377bd299feec100a200df6a278/batchshield-qa-demo.mp4
