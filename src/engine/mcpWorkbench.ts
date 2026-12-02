import type {
  AuditLedgerEntry,
  LotRecord,
  LotVerdict,
  McpReasoningStep,
  McpToolExecutionResult,
  McpToolName,
  PlantAuditSummaryItem
} from '../types';
import { findLotByKeyOrId } from '../data/fixtures';
import { appendLedgerEntry, verifyLedgerChain } from './auditLedger';
import { evaluateLotCompliance } from './complianceGates';
import { analyzeLotLineage } from './lotLineage';

export interface McpExecutionContext {
  lots: LotRecord[];
  ledgers: Record<string, AuditLedgerEntry[]>;
  nowIso?: string;
}

export function buildPlantAuditSummary(
  lots: readonly LotRecord[],
  ledgers: Record<string, AuditLedgerEntry[]>,
  plantOrProjectKey?: string
): PlantAuditSummaryItem[] {
  const filterKey = plantOrProjectKey?.trim().toUpperCase();
  const filtered =
    filterKey && filterKey !== 'ALL' && filterKey !== 'CAPA'
      ? lots.filter(
          (l) =>
            l.plantId.toUpperCase() === filterKey ||
            l.projectKey.toUpperCase() === filterKey ||
            l.industryDomain.toUpperCase() === filterKey
        )
      : [...lots];

  const items: PlantAuditSummaryItem[] = filtered.map((lot) => {
    const ledger = ledgers[lot.lotId] ?? [];
    const evalRes = evaluateLotCompliance(lot, ledger);
    const lineage = analyzeLotLineage(lot, 4);
    return {
      lotId: lot.lotId,
      issueKey: lot.issueKey,
      plantId: lot.plantId,
      productName: lot.productName,
      industryDomain: lot.industryDomain,
      score: evalRes.score,
      verdict: evalRes.verdict,
      criticalOpenCapas: evalRes.criticalOpenCapas,
      uncontainedShippedUnits: lineage.uncontainedShippedUnits,
      containmentPct: lineage.containmentPct,
      sodCompliant: evalRes.sodCheck.compliant,
      recallSlaTier: lineage.recallSlaTier
    };
  });

  // Rank highest risk (lowest score / uncontained units) first
  items.sort((a, b) => a.score - b.score || b.uncontainedShippedUnits - a.uncontainedShippedUnits);
  return items;
}

/**
 * Deterministic 4-tool Rovo / Atlassian MCP dispatcher returning grounded 5-step regulatory reasoning traces.
 */
export function dispatchMcpTool(
  tool: McpToolName,
  args: Record<string, unknown>,
  context: McpExecutionContext
): McpToolExecutionResult {
  const executedAt = context.nowIso ?? '2026-12-02T09:30:00Z';

  if (tool === 'evaluate-lot-release') {
    const key = String(args.lotOrIssueKey ?? 'LOT-MED-409');
    const lot = findLotByKeyOrId(context.lots, key);
    const ledger = context.ledgers[lot.lotId] ?? [];
    const evaluation = evaluateLotCompliance(lot, ledger, executedAt);

    const reasoningTrace: McpReasoningStep[] = [
      {
        step: 1,
        phase: 'Resolve Lot & Jira Issue',
        summary: `Resolved ${key} to ${lot.lotId} (${lot.issueKey}) at ${lot.plantId}.`,
        citations: [lot.lotId, lot.issueKey, lot.plantId]
      },
      {
        step: 2,
        phase: 'Score CAPAs & Confluence SOPs',
        summary: `Gate 1 CAPAs scored ${evaluation.gates[0].score}/25; Gate 2 Confluence SOPs scored ${evaluation.gates[1].score}/20.`,
        citations: [
          ...lot.capas.map((c) => c.id),
          ...lot.sops.map((s) => `${s.id}@${s.confluencePageId}`)
        ]
      },
      {
        step: 3,
        phase: 'Verify Supplier Containment & Cleanroom',
        summary: `Gate 3 Supplier Containment ${evaluation.gates[2].score}/20; Gate 4 ${lot.cleanroom.isoClass} ${evaluation.gates[3].score}/15.`,
        citations: [...lot.supplierLots.map((s) => s.id), lot.cleanroom.isoClass]
      },
      {
        step: 4,
        phase: 'Check Teamwork Graph Dual-Signatory SoD',
        summary: evaluation.sodCheck.compliant
          ? `SoD PASS: ${evaluation.sodCheck.qaApproverName} != ${evaluation.sodCheck.deviationOwnerName}.`
          : `SoD VIOLATION: ${evaluation.sodCheck.conflictReason}.`,
        citations: evaluation.sodCheck.teamworkGraphNodes
      },
      {
        step: 5,
        phase: 'Compute Regulatory Verdict',
        summary: `Final deterministic score ${evaluation.score}/100 -> ${evaluation.verdict} (${evaluation.blockers.length} blocker(s)).`,
        citations: [evaluation.verdict, ...evaluation.gates.map((g) => `${g.id}:${g.score}`)]
      }
    ];

    return { tool, ok: true, executedAt, reasoningTrace, payload: evaluation };
  }

  if (tool === 'trace-supplier-lot-impact') {
    const key = String(args.lotOrIssueKey ?? 'LOT-MED-409');
    const maxTier = typeof args.maxTier === 'number' ? args.maxTier : 4;
    const lot = findLotByKeyOrId(context.lots, key);
    const lineage = analyzeLotLineage(lot, maxTier);

    const reasoningTrace: McpReasoningStep[] = [
      {
        step: 1,
        phase: 'Anchor Tier-1 Supplier Roots',
        summary: `Anchored ${lineage.nodesByTier.SUPPLIER_LOT.length} supplier lot root(s) for ${lot.lotId}.`,
        citations: lineage.nodesByTier.SUPPLIER_LOT.map((n) => n.id)
      },
      {
        step: 2,
        phase: 'Traverse Sub-Assemblies (Tier 2)',
        summary: `Mapped ${lineage.nodesByTier.SUB_ASSEMBLY.length} intermediate sub-assembly node(s) via cycle-safe BFS.`,
        citations: lineage.nodesByTier.SUB_ASSEMBLY.map((n) => n.id)
      },
      {
        step: 3,
        phase: 'Link Finished Lots (Tier 3)',
        summary: `Evaluated ${lineage.nodesByTier.FINISHED_LOT.length} finished batch node(s); quarantined ${lineage.quarantinedUnits} units.`,
        citations: lineage.nodesByTier.FINISHED_LOT.map((n) => n.id)
      },
      {
        step: 4,
        phase: 'Quantify Hospital/Clinic Shipments (Tier 4)',
        summary: `Detected ${lineage.uncontainedShippedUnits} uncontained shipped units across ${lineage.criticalShipmentsAffected} critical shipment(s).`,
        citations: lineage.nodesByTier.SHIPMENT.map((n) => `${n.id}:${n.status}`)
      },
      {
        step: 5,
        phase: 'Assign Recall SLA Tier',
        summary: `Containment ${lineage.containmentPct}% -> Recall SLA ${lineage.recallSlaTier}.`,
        citations: [lineage.recallSlaTier, `containment=${lineage.containmentPct}%`]
      }
    ];

    return { tool, ok: true, executedAt, reasoningTrace, payload: lineage };
  }

  if (tool === 'audit-plant-deviations') {
    const plantOrProjectKey = String(args.plantOrProjectKey ?? 'CAPA');
    const maxRecords = Math.max(1, Math.min(25, Number(args.maxRecords ?? 10)));
    const summary = buildPlantAuditSummary(context.lots, context.ledgers, plantOrProjectKey).slice(
      0,
      maxRecords
    );

    const recallCount = summary.filter((s) => s.verdict === 'RECALL_ESCALATE').length;
    const holdCount = summary.filter((s) => s.verdict === 'HOLD_QUARANTINE').length;

    const reasoningTrace: McpReasoningStep[] = [
      {
        step: 1,
        phase: 'Scope Plant & Jira Project',
        summary: `Scoped audit to filter '${plantOrProjectKey}' across ${summary.length} active manufacturing lot(s).`,
        citations: summary.map((s) => s.plantId)
      },
      {
        step: 2,
        phase: 'Aggregate Open CAPA & Exposure Signals',
        summary: `Evaluated 6 compliance gates and 4-tier shipment exposures per lot.`,
        citations: summary.map((s) => s.issueKey)
      },
      {
        step: 3,
        phase: 'Cross-Check Teamwork Graph SoD',
        summary: `Identified ${summary.filter((s) => !s.sodCompliant).length} lot(s) with dual-signatory SoD conflicts.`,
        citations: summary.filter((s) => !s.sodCompliant).map((s) => s.lotId)
      },
      {
        step: 4,
        phase: 'Rank Recall & Quarantine Priority',
        summary: `Found ${recallCount} RECALL_ESCALATE and ${holdCount} HOLD_QUARANTINE lot(s).`,
        citations: summary.map((s) => `${s.lotId}:${s.verdict}`)
      },
      {
        step: 5,
        phase: 'Emit Prioritized Plant Radar',
        summary: `Highest-risk lot: ${summary[0]?.lotId ?? 'NONE'} (score ${summary[0]?.score ?? 0}/100).`,
        citations: summary[0] ? [summary[0].lotId, summary[0].issueKey] : []
      }
    ];

    return {
      tool,
      ok: true,
      executedAt,
      reasoningTrace,
      payload: { plantOrProjectKey, totalAudited: summary.length, lots: summary }
    };
  }

  // record-qa-esign-attestation
  const key = String(args.lotOrIssueKey ?? 'LOT-MED-409');
  const lot = findLotByKeyOrId(context.lots, key);
  const verdict = String(args.verdict ?? 'HOLD_QUARANTINE') as LotVerdict;
  const signerId = String(args.signerId ?? '').trim();
  const signerName = String(args.signerName ?? '').trim();
  const rationale = String(args.rationale ?? '').trim();

  if (!signerId || !signerName || !rationale) {
    return {
      tool,
      ok: false,
      executedAt,
      error: 'signerId, signerName, and rationale are required for 21 CFR Part 11 attestation.',
      reasoningTrace: [
        {
          step: 1,
          phase: 'Validate Attestation Inputs',
          summary: 'Rejected e-sign request because signerId, signerName, or rationale was blank.',
          citations: [lot.lotId]
        }
      ],
      payload: null
    };
  }

  // Strict Separation-of-Duties enforcement when attempting LOT_APPROVED
  if (verdict === 'LOT_APPROVED' && signerId === lot.deviationOwner.accountId) {
    return {
      tool,
      ok: false,
      executedAt,
      error: `21 CFR SoD Violation: ${signerName} (${signerId}) is the deviation owner on ${lot.issueKey} and cannot sign LOT_APPROVED.`,
      reasoningTrace: [
        {
          step: 1,
          phase: 'Resolve Target Lot',
          summary: `Loaded ${lot.lotId} (${lot.issueKey}) owned by ${lot.deviationOwner.displayName}.`,
          citations: [lot.lotId, lot.issueKey]
        },
        {
          step: 2,
          phase: 'Teamwork Graph SoD Guard',
          summary: `Blocked self-approval attempt by ${signerId} matching deviationOwner.`,
          citations: [`graph:user:${signerId}`, `graph:team:${lot.deviationOwner.teamId}`]
        },
        {
          step: 3,
          phase: 'Abort Ledger Append',
          summary: 'No entry appended to the 21 CFR Part 11 hash chain.',
          citations: ['SOD_BLOCKED']
        },
        {
          step: 4,
          phase: 'Recommend Independent Approver',
          summary: `Route attestation to ${lot.candidateApprovers.map((c) => c.displayName).join(' or ')}.`,
          citations: lot.candidateApprovers.map((c) => c.accountId)
        },
        {
          step: 5,
          phase: 'Return Denial',
          summary: 'Returned compliance denial per FDA 21 CFR 211.22 / ISO 13485 §8.2.4.',
          citations: ['21CFR_211.22']
        }
      ],
      payload: null
    };
  }

  const existing = context.ledgers[lot.lotId] ?? [];
  const updatedLedger = appendLedgerEntry(existing, {
    timestamp: executedAt,
    lotId: lot.lotId,
    issueKey: lot.issueKey,
    verdict,
    signerId,
    signerName,
    signerRole:
      signerId === lot.deviationOwner.accountId ? 'Deviation Owner (Hold Only)' : 'Independent QA Approver',
    meaning: `21 CFR Part 11 ${verdict} Attestation`,
    rationale
  });
  context.ledgers[lot.lotId] = updatedLedger;
  const verification = verifyLedgerChain(updatedLedger);
  const head = updatedLedger[updatedLedger.length - 1];

  const reasoningTrace: McpReasoningStep[] = [
    {
      step: 1,
      phase: 'Resolve Target Lot & Prior Chain',
      summary: `Loaded ${lot.lotId} (${lot.issueKey}) with ${existing.length} existing ledger record(s).`,
      citations: [lot.lotId, lot.issueKey]
    },
    {
      step: 2,
      phase: 'Enforce Dual-Signatory Separation-of-Duties',
      summary: `Verified signer ${signerName} (${signerId}) satisfies SoD rules for ${verdict}.`,
      citations: [`graph:user:${signerId}`, `owner:${lot.deviationOwner.accountId}`]
    },
    {
      step: 3,
      phase: 'Compute FIPS 180-4 SHA-256 Digest',
      summary: `Chained sequence #${head.sequence} onto prevHash ${head.prevHash.slice(0, 12)}...`,
      citations: [head.entryHash]
    },
    {
      step: 4,
      phase: 'Verify Full Hash Chain Integrity',
      summary: `Verified ${verification.checkedCount} entries: valid=${verification.valid}.`,
      citations: [verification.headHash]
    },
    {
      step: 5,
      phase: 'Persist 21 CFR Part 11 Attestation',
      summary: `Recorded ${verdict} attestation for ${lot.lotId} at ${executedAt}.`,
      citations: [head.entryHash.slice(0, 16), verdict]
    }
  ];

  return {
    tool,
    ok: true,
    executedAt,
    reasoningTrace,
    payload: {
      entry: head,
      verification,
      ledgerLength: updatedLedger.length
    }
  };
}
