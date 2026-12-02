import type {
  AuditLedgerEntry,
  ComplianceEvaluation,
  GateScoreResult,
  GateStatus,
  LotRecord,
  LotVerdict,
  SeparationOfDutiesCheck
} from '../types';
import { verifyLedgerChain } from './auditLedger';

function statusFromRatio(score: number, weight: number): GateStatus {
  const ratio = weight > 0 ? score / weight : 0;
  if (ratio >= 0.85) return 'PASS';
  if (ratio >= 0.5) return 'WARN';
  return 'FAIL';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function evaluateSeparationOfDuties(lot: LotRecord): SeparationOfDutiesCheck {
  const owner = lot.deviationOwner;
  const approver = lot.qaApprover;
  const teamworkGraphNodes = [
    `graph:user:${owner.accountId}`,
    `graph:team:${owner.teamId}`
  ];

  if (!approver) {
    return {
      compliant: false,
      deviationOwnerId: owner.accountId,
      deviationOwnerName: owner.displayName,
      qaApproverId: null,
      qaApproverName: null,
      conflictReason: 'Independent QA approver is not assigned in Teamwork Graph',
      teamworkGraphNodes
    };
  }

  teamworkGraphNodes.push(`graph:user:${approver.accountId}`, `graph:team:${approver.teamId}`);

  if (approver.accountId === owner.accountId) {
    return {
      compliant: false,
      deviationOwnerId: owner.accountId,
      deviationOwnerName: owner.displayName,
      qaApproverId: approver.accountId,
      qaApproverName: approver.displayName,
      conflictReason: `Self-approval violation: ${approver.displayName} (${approver.accountId}) is both deviation owner and QA approver`,
      teamworkGraphNodes
    };
  }

  return {
    compliant: true,
    deviationOwnerId: owner.accountId,
    deviationOwnerName: owner.displayName,
    qaApproverId: approver.accountId,
    qaApproverName: approver.displayName,
    conflictReason: null,
    teamworkGraphNodes
  };
}

/**
 * Evaluates a regulated manufacturing lot across 6 weighted gates totaling 100 points.
 */
export function evaluateLotCompliance(
  lot: LotRecord,
  ledgerEntries: readonly AuditLedgerEntry[] = [],
  evaluatedAt = '2026-12-02T09:30:00Z'
): ComplianceEvaluation {
  const blockers: string[] = [];
  const recommendedActions: string[] = [];

  // Gate 1: Open CAPAs & Deviations (25 pts)
  const openCapas = lot.capas.filter((c) => c.state !== 'CLOSED');
  const criticalOpen = openCapas.filter((c) => c.severity === 'CRITICAL');
  const majorOpen = openCapas.filter((c) => c.severity === 'MAJOR');
  const minorOpen = openCapas.filter((c) => c.severity === 'MINOR');

  const capaPenalty = criticalOpen.length * 14 + majorOpen.length * 7 + minorOpen.length * 3;
  const capaScore = clamp(25 - capaPenalty, 0, 25);
  const capaFindings =
    openCapas.length === 0
      ? ['All lot CAPAs and deviations are closed']
      : openCapas.map((c) => `${c.id} (${c.severity}, ${c.state}): ${c.title}`);

  if (criticalOpen.length > 0) {
    blockers.push(`${criticalOpen.length} critical open CAPA(s): ${criticalOpen.map((c) => c.id).join(', ')}`);
    recommendedActions.push(`Resolve or contain critical CAPA ${criticalOpen.map((c) => c.id).join(', ')}`);
  }

  const gate1: GateScoreResult = {
    id: 'open_capas',
    name: 'Open CAPAs & Deviations',
    weight: 25,
    score: capaScore,
    status: criticalOpen.length > 0 ? 'FAIL' : statusFromRatio(capaScore, 25),
    findings: capaFindings,
    citations: lot.capas.map((c) => c.id)
  };

  // Gate 2: Confluence SOP & Batch Record Traceability (20 pts)
  let sopPenalty = 0;
  const sopFindings: string[] = [];
  for (const sop of lot.sops) {
    if (!sop.approved) {
      sopPenalty += 8;
      sopFindings.push(`${sop.id} (${sop.confluencePageId}) is unapproved`);
      recommendedActions.push(`Approve Confluence SOP ${sop.id} (${sop.confluencePageId})`);
    }
    if (sop.revision !== sop.expectedRevision) {
      sopPenalty += 6;
      sopFindings.push(`${sop.id} revision ${sop.revision} lags required ${sop.expectedRevision}`);
    }
    if (!sop.ebrLinked) {
      sopPenalty += 6;
      sopFindings.push(`${sop.id} is not linked to the electronic Batch Record`);
    }
  }
  if (lot.sops.length === 0) {
    sopPenalty = 20;
    sopFindings.push('No Confluence SOPs linked to this lot');
  }
  const sopScore = clamp(20 - sopPenalty, 0, 20);
  if (sopFindings.length === 0) {
    sopFindings.push(`All ${lot.sops.length} Confluence SOPs approved at current revision and eBR-linked`);
  }

  const gate2: GateScoreResult = {
    id: 'sop_traceability',
    name: 'Confluence SOP & Batch Record Traceability',
    weight: 20,
    score: sopScore,
    status: statusFromRatio(sopScore, 20),
    findings: sopFindings,
    citations: lot.sops.map((s) => `${s.id}@${s.confluencePageId}`)
  };

  // Gate 3: Supplier Lot Quarantine & Containment (20 pts)
  let supplierPenalty = 0;
  const supplierFindings: string[] = [];
  for (const sup of lot.supplierLots) {
    if (sup.quarantineState === 'DEFECT_SUSPECT') {
      supplierPenalty += 12;
      supplierFindings.push(`${sup.id} (${sup.materialName}) flagged DEFECT_SUSPECT (${sup.affectedUnits} units)`);
      blockers.push(`Unquarantined suspect supplier lot ${sup.id}`);
      recommendedActions.push(`Quarantine supplier lot ${sup.id} and downstream sub-assemblies`);
    } else if (sup.quarantineState === 'QUARANTINED') {
      supplierPenalty += 4;
      supplierFindings.push(`${sup.id} held in physical quarantine (${sup.affectedUnits} units isolated)`);
    }
    if (!sup.coaVerified) {
      supplierPenalty += 6;
      supplierFindings.push(`${sup.id} missing verified Certificate of Analysis (CoA)`);
      recommendedActions.push(`Verify CoA for supplier lot ${sup.id}`);
    }
  }
  const uncontainedShipments = lot.lineageNodes.filter(
    (n) => n.tier === 'SHIPMENT' && n.status === 'EXPOSED_SHIPPED'
  );
  if (uncontainedShipments.length > 0) {
    supplierPenalty += Math.min(10, uncontainedShipments.length * 4);
    supplierFindings.push(
      `${uncontainedShipments.length} downstream shipment node(s) still EXPOSED_SHIPPED (${uncontainedShipments.reduce((s, n) => s + n.unitCount, 0)} units)`
    );
  }
  const supplierScore = clamp(20 - supplierPenalty, 0, 20);
  if (supplierFindings.length === 0) {
    supplierFindings.push(`All ${lot.supplierLots.length} supplier lots CoA-verified and released`);
  }

  const gate3: GateScoreResult = {
    id: 'supplier_quarantine',
    name: 'Supplier Lot Quarantine & Containment',
    weight: 20,
    score: supplierScore,
    status: uncontainedShipments.length > 0 || supplierScore < 10 ? 'FAIL' : statusFromRatio(supplierScore, 20),
    findings: supplierFindings,
    citations: lot.supplierLots.map((s) => s.id)
  };

  // Gate 4: Cleanroom & Calibration Evidence (15 pts)
  let cleanPenalty = 0;
  const cleanFindings: string[] = [];
  if (!lot.cleanroom.particulatePass) {
    cleanPenalty += 7;
    cleanFindings.push(`${lot.cleanroom.isoClass} particulate limit exceeded`);
  }
  if (!lot.cleanroom.microbialPass) {
    cleanPenalty += 7;
    cleanFindings.push(`${lot.cleanroom.isoClass} microbial bioburden check failed`);
  }
  if (!lot.cleanroom.calibrationValid) {
    cleanPenalty += 6;
    cleanFindings.push('Critical metrology calibration certificate expired');
  } else if (lot.cleanroom.calibrationHoursToExpiry <= 72) {
    cleanPenalty += 3;
    cleanFindings.push(`Instrument calibration expires in ${lot.cleanroom.calibrationHoursToExpiry}h`);
  }
  if (lot.cleanroom.excursionNotes) {
    cleanPenalty += 4;
    cleanFindings.push(lot.cleanroom.excursionNotes);
    recommendedActions.push('Complete environmental excursion impact assessment');
  }
  const cleanScore = clamp(15 - cleanPenalty, 0, 15);
  if (cleanFindings.length === 0) {
    cleanFindings.push(`${lot.cleanroom.isoClass} particulate/microbial pass & calibration valid`);
  }

  const gate4: GateScoreResult = {
    id: 'cleanroom_calibration',
    name: 'Cleanroom & Calibration Evidence',
    weight: 15,
    score: cleanScore,
    status: statusFromRatio(cleanScore, 15),
    findings: cleanFindings,
    citations: [lot.cleanroom.isoClass]
  };

  // Gate 5: Teamwork Graph Dual-Signatory Separation-of-Duties (10 pts)
  const sodCheck = evaluateSeparationOfDuties(lot);
  const sodScore = sodCheck.compliant ? 10 : 0;
  if (!sodCheck.compliant) {
    blockers.push(sodCheck.conflictReason ?? 'Teamwork Graph Separation-of-Duties failure');
    recommendedActions.push('Reassign QA approver in Teamwork Graph to an independent QA signatory');
  }

  const gate5: GateScoreResult = {
    id: 'dual_signatory_sod',
    name: 'Teamwork Graph Dual-Signatory SoD',
    weight: 10,
    score: sodScore,
    status: sodCheck.compliant ? 'PASS' : 'FAIL',
    findings: sodCheck.compliant
      ? [`Verified independent QA approver ${sodCheck.qaApproverName} != deviation owner ${sodCheck.deviationOwnerName}`]
      : [sodCheck.conflictReason ?? 'Dual-signatory SoD conflict'],
    citations: sodCheck.teamworkGraphNodes
  };

  // Gate 6: 21 CFR Part 11 Electronic Audit Trail & SLA (10 pts)
  const verification = verifyLedgerChain(ledgerEntries);
  const minSlaHours = openCapas.length > 0 ? Math.min(...openCapas.map((c) => c.slaHoursRemaining)) : 999;
  let cfrPenalty = 0;
  const cfrFindings: string[] = [];

  if (!verification.valid) {
    cfrPenalty += 10;
    cfrFindings.push(verification.failureReason ?? '21 CFR Part 11 ledger hash chain invalid');
    blockers.push('21 CFR Part 11 hash chain integrity failure');
  } else if (ledgerEntries.length === 0) {
    cfrPenalty += 3;
    cfrFindings.push('Awaiting initial 21 CFR Part 11 electronic attestation');
  } else {
    cfrFindings.push(`SHA-256 chain verified across ${ledgerEntries.length} attestation(s)`);
  }

  if (minSlaHours <= 0) {
    cfrPenalty += 5;
    cfrFindings.push('CAPA regulatory response SLA breached');
  } else if (minSlaHours <= 12) {
    cfrPenalty += 2;
    cfrFindings.push(`CAPA SLA window critical (${minSlaHours}h remaining)`);
  }

  const cfrScore = clamp(10 - cfrPenalty, 0, 10);
  const gate6: GateScoreResult = {
    id: 'cfr_audit_sla',
    name: '21 CFR Part 11 Audit Trail & SLA',
    weight: 10,
    score: cfrScore,
    status: !verification.valid ? 'FAIL' : statusFromRatio(cfrScore, 10),
    findings: cfrFindings,
    citations: [verification.headHash.slice(0, 16)]
  };

  const gates = [gate1, gate2, gate3, gate4, gate5, gate6];
  const score = gates.reduce((sum, g) => sum + g.score, 0);

  const criticalShipments = lot.lineageNodes.filter(
    (n) => n.tier === 'SHIPMENT' && n.status === 'EXPOSED_SHIPPED' && n.criticalRecallRisk
  );

  let verdict: LotVerdict;
  if (lot.activeRecallFlag || score < 45 || criticalShipments.length >= 2) {
    verdict = 'RECALL_ESCALATE';
  } else if (score >= 85 && sodCheck.compliant && criticalOpen.length === 0 && verification.valid) {
    verdict = 'LOT_APPROVED';
  } else {
    verdict = 'HOLD_QUARANTINE';
  }

  return {
    lotId: lot.lotId,
    issueKey: lot.issueKey,
    plantId: lot.plantId,
    productName: lot.productName,
    score,
    verdict,
    gates,
    sodCheck,
    criticalOpenCapas: criticalOpen.length,
    blockers,
    recommendedActions,
    evaluatedAt
  };
}
