import type {
  AuditLedgerEntry,
  LotRecord,
  WhatIfSimulationInput,
  WhatIfSimulationResult
} from '../types';
import { evaluateLotCompliance } from './complianceGates';
import { analyzeLotLineage } from './lotLineage';

function cloneLot(lot: LotRecord): LotRecord {
  return {
    ...lot,
    standards: [...lot.standards],
    deviationOwner: { ...lot.deviationOwner },
    qaApprover: lot.qaApprover ? { ...lot.qaApprover } : null,
    candidateApprovers: lot.candidateApprovers.map((c) => ({ ...c })),
    capas: lot.capas.map((c) => ({ ...c })),
    sops: lot.sops.map((s) => ({ ...s })),
    supplierLots: lot.supplierLots.map((s) => ({ ...s })),
    cleanroom: { ...lot.cleanroom },
    lineageNodes: lot.lineageNodes.map((n) => ({ ...n })),
    lineageEdges: lot.lineageEdges.map((e) => ({ ...e })),
    initialLedgerSeed: lot.initialLedgerSeed.map((l) => ({ ...l }))
  };
}

function collectReachableNodeIds(lot: LotRecord, startId: string): Set<string> {
  const adj = new Map<string, string[]>();
  for (const edge of lot.lineageEdges) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from)!.push(edge.to);
  }
  const visited = new Set<string>([startId]);
  const queue = [startId];
  let idx = 0;
  while (idx < queue.length) {
    const cur = queue[idx++];
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited;
}

/**
 * Immutable CAPA & Quarantine What-If Simulator.
 * Recomputes all 6 compliance gates, 4-tier lineage exposure, and dual-signatory SoD without mutating inputs.
 */
export function simulateCapaRemediation(
  lot: LotRecord,
  input: WhatIfSimulationInput,
  ledgerEntries: readonly AuditLedgerEntry[] = []
): WhatIfSimulationResult {
  const baseline = evaluateLotCompliance(lot, ledgerEntries);
  const baselineLineage = analyzeLotLineage(lot, 4);

  const simLot = cloneLot(lot);
  const resolvedSet = new Set(input.resolvedCapaIds);
  const quarantineSet = new Set(input.quarantinedSupplierLotIds);
  const sopSet = new Set(input.verifiedSopIds);

  for (const capa of simLot.capas) {
    if (resolvedSet.has(capa.id)) {
      capa.state = 'CLOSED';
      capa.slaHoursRemaining = Math.max(capa.slaHoursRemaining, 24);
    }
  }

  for (const sup of simLot.supplierLots) {
    if (quarantineSet.has(sup.id)) {
      sup.quarantineState = 'QUARANTINED';
      sup.coaVerified = true;

      const reachable = collectReachableNodeIds(simLot, sup.id);
      for (const node of simLot.lineageNodes) {
        if (reachable.has(node.id) && node.status === 'EXPOSED_SHIPPED') {
          node.status = 'QUARANTINED';
          node.criticalRecallRisk = false;
        }
      }
    }
  }

  for (const sop of simLot.sops) {
    if (sopSet.has(sop.id)) {
      sop.approved = true;
      sop.revision = sop.expectedRevision;
      sop.ebrLinked = true;
    }
  }

  if (input.reassignedQaApproverId) {
    const candidate = simLot.candidateApprovers.find(
      (c) => c.accountId === input.reassignedQaApproverId
    );
    if (candidate) {
      simLot.qaApprover = { ...candidate };
    }
  }

  if (input.clearCleanroomExcursion) {
    simLot.cleanroom.particulatePass = true;
    simLot.cleanroom.microbialPass = true;
    simLot.cleanroom.calibrationValid = true;
    simLot.cleanroom.calibrationHoursToExpiry = Math.max(
      simLot.cleanroom.calibrationHoursToExpiry,
      720
    );
    simLot.cleanroom.excursionNotes = null;
  }

  const remainingExposed = simLot.lineageNodes.some(
    (n) => n.tier === 'SHIPMENT' && n.status === 'EXPOSED_SHIPPED'
  );
  if (!remainingExposed && quarantineSet.size > 0) {
    simLot.activeRecallFlag = false;
  }

  const simulated = evaluateLotCompliance(simLot, ledgerEntries);
  const simulatedLineage = analyzeLotLineage(simLot, 4);

  const exposedUnitsCleared = Math.max(
    0,
    baselineLineage.uncontainedShippedUnits - simulatedLineage.uncontainedShippedUnits
  );

  return {
    lotId: lot.lotId,
    baseline,
    simulated,
    baselineLineage,
    simulatedLineage,
    scoreDelta: simulated.score - baseline.score,
    containmentDeltaPct: simulatedLineage.containmentPct - baselineLineage.containmentPct,
    exposedUnitsCleared,
    sodResolved: !baseline.sodCheck.compliant && simulated.sodCheck.compliant,
    verdictTransition:
      baseline.verdict === simulated.verdict
        ? baseline.verdict
        : `${baseline.verdict} -> ${simulated.verdict}`
  };
}
