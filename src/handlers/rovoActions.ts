import { exportQualityPacketAdf } from '../engine/auditLedger';
import { evaluateLotCompliance } from '../engine/complianceGates';
import { analyzeLotLineage } from '../engine/lotLineage';
import { dispatchMcpTool } from '../engine/mcpWorkbench';
import { postJiraAdfComment, resolveLotWorkspaceContext } from '../services/atlassianContext';
import { loadAllLotLedgers, saveLotLedger } from '../services/ledgerStore';

interface RovoActionEvent {
  lotOrIssueKey?: string;
  maxTier?: number;
  plantOrProjectKey?: string;
  maxRecords?: number;
  verdict?: string;
  signerId?: string;
  signerName?: string;
  rationale?: string;
  postJiraComment?: boolean;
  payload?: Record<string, unknown>;
}

function extractParams(event: RovoActionEvent): Record<string, unknown> {
  if (event && typeof event.payload === 'object' && event.payload !== null) {
    return event.payload;
  }
  return (event ?? {}) as Record<string, unknown>;
}

export async function evaluateLotReleaseAction(event: RovoActionEvent) {
  const params = extractParams(event);
  const key = String(params.lotOrIssueKey ?? 'LOT-MED-409');
  const { lots } = await resolveLotWorkspaceContext(key);
  const ledgers = await loadAllLotLedgers();
  return dispatchMcpTool('evaluate-lot-release', { lotOrIssueKey: key }, { lots, ledgers });
}

export async function traceSupplierLotImpactAction(event: RovoActionEvent) {
  const params = extractParams(event);
  const key = String(params.lotOrIssueKey ?? 'LOT-MED-409');
  const maxTier = params.maxTier !== undefined ? Number(params.maxTier) : 4;
  const { lots } = await resolveLotWorkspaceContext(key);
  const ledgers = await loadAllLotLedgers();
  return dispatchMcpTool(
    'trace-supplier-lot-impact',
    { lotOrIssueKey: key, maxTier },
    { lots, ledgers }
  );
}

export async function auditPlantDeviationsAction(event: RovoActionEvent) {
  const params = extractParams(event);
  const plantOrProjectKey = String(params.plantOrProjectKey ?? 'CAPA');
  const maxRecords = params.maxRecords !== undefined ? Number(params.maxRecords) : 10;
  const { lots } = await resolveLotWorkspaceContext();
  const ledgers = await loadAllLotLedgers();
  return dispatchMcpTool(
    'audit-plant-deviations',
    { plantOrProjectKey, maxRecords },
    { lots, ledgers }
  );
}

export async function recordQaEsignAttestationAction(event: RovoActionEvent) {
  const params = extractParams(event);
  const key = String(params.lotOrIssueKey ?? 'LOT-MED-409');
  const { lots, activeLot } = await resolveLotWorkspaceContext(key);
  const ledgers = await loadAllLotLedgers();

  const result = dispatchMcpTool('record-qa-esign-attestation', params, {
    lots,
    ledgers,
    nowIso: new Date().toISOString()
  });

  if (result.ok) {
    const updatedLedger = ledgers[activeLot.lotId];
    await saveLotLedger(activeLot.lotId, updatedLedger);
    if (Boolean(params.postJiraComment)) {
      const evaluation = evaluateLotCompliance(activeLot, updatedLedger);
      const lineage = analyzeLotLineage(activeLot, 4);
      const adf = exportQualityPacketAdf(evaluation, lineage, updatedLedger);
      await postJiraAdfComment(activeLot.issueKey, adf);
    }
  }

  return result;
}
