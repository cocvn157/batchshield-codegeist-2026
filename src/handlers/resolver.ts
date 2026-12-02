import Resolver from '@forge/resolver';
import {
  exportQualityPacketAdf,
  exportQualityPacketMarkdown,
  verifyLedgerChain
} from '../engine/auditLedger';
import { simulateCapaRemediation } from '../engine/capaWhatIf';
import { evaluateLotCompliance } from '../engine/complianceGates';
import { analyzeLotLineage } from '../engine/lotLineage';
import { dispatchMcpTool } from '../engine/mcpWorkbench';
import { postJiraAdfComment, resolveLotWorkspaceContext } from '../services/atlassianContext';
import { loadAllLotLedgers, loadLotLedger, saveLotLedger } from '../services/ledgerStore';
import type {
  ComplianceEvaluation,
  LedgerVerificationResult,
  LineageAnalysis,
  LotVerdict,
  McpToolName,
  WhatIfSimulationInput,
  WorkspaceState
} from '../types';

const resolver = new Resolver();

resolver.define('getWorkspaceState', async (req): Promise<WorkspaceState> => {
  const payload = (req.payload ?? {}) as { lotOrIssueKey?: string };
  const contextIssue = (req.context as { extension?: { issue?: { key?: string }; project?: { key?: string } } })
    ?.extension;
  const issueKey = contextIssue?.issue?.key ?? null;
  const projectKey = contextIssue?.project?.key ?? null;

  const { mode, lots, activeLot } = await resolveLotWorkspaceContext(
    payload.lotOrIssueKey ?? issueKey ?? 'LOT-MED-409'
  );
  const ledgers = await loadAllLotLedgers();

  const evaluations: Record<string, ComplianceEvaluation> = {};
  const lineages: Record<string, LineageAnalysis> = {};
  const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

  for (const lot of lots) {
    const ledger = ledgers[lot.lotId] ?? [];
    evaluations[lot.lotId] = evaluateLotCompliance(lot, ledger);
    lineages[lot.lotId] = analyzeLotLineage(lot, 4);
    ledgerVerifications[lot.lotId] = verifyLedgerChain(ledger);
  }

  return {
    mode,
    activeLotId: activeLot.lotId,
    activeIssueKey: issueKey,
    activeProjectKey: projectKey,
    lots,
    evaluations,
    lineages,
    ledgers,
    ledgerVerifications
  };
});

resolver.define('evaluateLot', async (req) => {
  const payload = (req.payload ?? {}) as { lotOrIssueKey?: string };
  const { activeLot } = await resolveLotWorkspaceContext(payload.lotOrIssueKey);
  const ledger = await loadLotLedger(activeLot.lotId);
  return evaluateLotCompliance(activeLot, ledger);
});

resolver.define('simulateWhatIf', async (req) => {
  const payload = (req.payload ?? {}) as {
    lotOrIssueKey?: string;
    simulation?: WhatIfSimulationInput;
  };
  const { activeLot } = await resolveLotWorkspaceContext(payload.lotOrIssueKey);
  const ledger = await loadLotLedger(activeLot.lotId);
  const simInput: WhatIfSimulationInput = payload.simulation ?? {
    resolvedCapaIds: [],
    quarantinedSupplierLotIds: [],
    verifiedSopIds: []
  };
  return simulateCapaRemediation(activeLot, simInput, ledger);
});

resolver.define('traceLineage', async (req) => {
  const payload = (req.payload ?? {}) as { lotOrIssueKey?: string; maxTier?: number };
  const { activeLot } = await resolveLotWorkspaceContext(payload.lotOrIssueKey);
  return analyzeLotLineage(activeLot, payload.maxTier ?? 4);
});

resolver.define('runMcpTool', async (req) => {
  const payload = (req.payload ?? {}) as {
    tool: McpToolName;
    args?: Record<string, unknown>;
  };
  const { lots } = await resolveLotWorkspaceContext();
  const ledgers = await loadAllLotLedgers();
  const result = dispatchMcpTool(payload.tool, payload.args ?? {}, {
    lots,
    ledgers,
    nowIso: new Date().toISOString()
  });

  if (payload.tool === 'record-qa-esign-attestation' && result.ok) {
    const key = String(payload.args?.lotOrIssueKey ?? '');
    const targetLot = lots.find((l) => l.lotId === key || l.issueKey === key);
    if (targetLot && ledgers[targetLot.lotId]) {
      await saveLotLedger(targetLot.lotId, ledgers[targetLot.lotId]);
    }
  }

  return result;
});

resolver.define('recordSignoff', async (req) => {
  const payload = (req.payload ?? {}) as {
    lotOrIssueKey: string;
    verdict: LotVerdict;
    signerId: string;
    signerName: string;
    rationale: string;
    postJiraComment?: boolean;
  };
  const { lots, activeLot } = await resolveLotWorkspaceContext(payload.lotOrIssueKey);
  const ledgers = await loadAllLotLedgers();

  const result = dispatchMcpTool(
    'record-qa-esign-attestation',
    {
      lotOrIssueKey: activeLot.lotId,
      verdict: payload.verdict,
      signerId: payload.signerId,
      signerName: payload.signerName,
      rationale: payload.rationale
    },
    {
      lots,
      ledgers,
      nowIso: new Date().toISOString()
    }
  );

  if (result.ok) {
    const updatedLedger = ledgers[activeLot.lotId];
    await saveLotLedger(activeLot.lotId, updatedLedger);
    if (payload.postJiraComment) {
      const evaluation = evaluateLotCompliance(activeLot, updatedLedger);
      const lineage = analyzeLotLineage(activeLot, 4);
      const adf = exportQualityPacketAdf(evaluation, lineage, updatedLedger);
      await postJiraAdfComment(activeLot.issueKey, adf);
    }
  }

  return {
    ...result,
    ledger: ledgers[activeLot.lotId],
    verification: verifyLedgerChain(ledgers[activeLot.lotId])
  };
});

resolver.define('exportQualityPacket', async (req) => {
  const payload = (req.payload ?? {}) as { lotOrIssueKey?: string };
  const { activeLot } = await resolveLotWorkspaceContext(payload.lotOrIssueKey);
  const ledger = await loadLotLedger(activeLot.lotId);
  const evaluation = evaluateLotCompliance(activeLot, ledger);
  const lineage = analyzeLotLineage(activeLot, 4);

  return {
    lotId: activeLot.lotId,
    markdown: exportQualityPacketMarkdown(evaluation, lineage, ledger),
    adf: exportQualityPacketAdf(evaluation, lineage, ledger)
  };
});

export const handler = resolver.getDefinitions();
