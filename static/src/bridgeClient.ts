import { BATCHSHIELD_FIXTURES, buildInitialLedgers, findLotByKeyOrId } from '../../src/data/fixtures';
import {
  exportQualityPacketAdf,
  exportQualityPacketMarkdown,
  verifyLedgerChain
} from '../../src/engine/auditLedger';
import { simulateCapaRemediation } from '../../src/engine/capaWhatIf';
import { evaluateLotCompliance } from '../../src/engine/complianceGates';
import { analyzeLotLineage } from '../../src/engine/lotLineage';
import { dispatchMcpTool } from '../../src/engine/mcpWorkbench';
import type {
  AuditLedgerEntry,
  ComplianceEvaluation,
  LedgerVerificationResult,
  LineageAnalysis,
  LotRecord,
  LotVerdict,
  McpToolExecutionResult,
  McpToolName,
  WhatIfSimulationInput,
  WhatIfSimulationResult,
  WorkspaceState
} from '../../src/types';

function cloneFixtures(): LotRecord[] {
  return BATCHSHIELD_FIXTURES.map((lot) => ({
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
  }));
}

class StandaloneStore {
  lots: LotRecord[] = cloneFixtures();
  ledgers: Record<string, AuditLedgerEntry[]> = buildInitialLedgers(this.lots);

  getWorkspaceState(lotOrIssueKey?: string): WorkspaceState {
    const activeLot = findLotByKeyOrId(this.lots, lotOrIssueKey ?? 'LOT-MED-409');
    const evaluations: Record<string, ComplianceEvaluation> = {};
    const lineages: Record<string, LineageAnalysis> = {};
    const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

    for (const lot of this.lots) {
      const ledger = this.ledgers[lot.lotId] ?? [];
      evaluations[lot.lotId] = evaluateLotCompliance(lot, ledger);
      lineages[lot.lotId] = analyzeLotLineage(lot, 4);
      ledgerVerifications[lot.lotId] = verifyLedgerChain(ledger);
    }

    return {
      mode: 'standalone-demo',
      activeLotId: activeLot.lotId,
      activeIssueKey: null,
      activeProjectKey: null,
      lots: this.lots,
      evaluations,
      lineages,
      ledgers: this.ledgers,
      ledgerVerifications
    };
  }
}

type BridgeModule = typeof import('@forge/bridge');
let bridgeModulePromise: Promise<BridgeModule> | null = null;

function hasForgeBridge(): boolean {
  const g = globalThis as { __bridge?: { callBridge?: unknown } };
  return Boolean(g.__bridge && g.__bridge.callBridge);
}

async function getBridge(): Promise<BridgeModule> {
  if (!bridgeModulePromise) {
    bridgeModulePromise = import('@forge/bridge');
  }
  return bridgeModulePromise;
}

const standaloneStore = new StandaloneStore();
let isForgeHost: boolean | null = null;

async function detectForgeHost(): Promise<boolean> {
  if (isForgeHost !== null) return isForgeHost;
  try {
    if (!hasForgeBridge()) {
      isForgeHost = false;
      return false;
    }
    const bridge = await getBridge();
    const ctx = await Promise.race([
      bridge.view.getContext(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 650))
    ]);
    isForgeHost = Boolean(ctx && typeof ctx === 'object');
  } catch {
    isForgeHost = false;
  }
  return isForgeHost;
}

async function invokeForge<T>(fnKey: string, payload?: Record<string, unknown>): Promise<T> {
  const bridge = await getBridge();
  const res = await bridge.invoke<T>(fnKey, payload);
  if (res && typeof res === 'object' && 'body' in res) {
    return (res as unknown as { body: T }).body;
  }
  return res as T;
}

export async function fetchWorkspaceState(lotOrIssueKey?: string): Promise<WorkspaceState> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<WorkspaceState>('getWorkspaceState', { lotOrIssueKey });
    } catch {
      // Fall back cleanly if Forge resolver fails
    }
  }
  return standaloneStore.getWorkspaceState(lotOrIssueKey);
}

export async function runWhatIfSimulation(
  lotOrIssueKey: string,
  simulation: WhatIfSimulationInput
): Promise<WhatIfSimulationResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<WhatIfSimulationResult>('simulateWhatIf', { lotOrIssueKey, simulation });
    } catch {
      // Fall back locally
    }
  }
  const lot = findLotByKeyOrId(standaloneStore.lots, lotOrIssueKey);
  const ledger = standaloneStore.ledgers[lot.lotId] ?? [];
  return simulateCapaRemediation(lot, simulation, ledger);
}

export async function executeMcpToolCall(
  tool: McpToolName,
  args: Record<string, unknown>
): Promise<McpToolExecutionResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<McpToolExecutionResult>('runMcpTool', { tool, args });
    } catch {
      // Fall back locally
    }
  }
  return dispatchMcpTool(tool, args, {
    lots: standaloneStore.lots,
    ledgers: standaloneStore.ledgers,
    nowIso: new Date().toISOString()
  });
}

export async function submitQaSignoff(payload: {
  lotOrIssueKey: string;
  verdict: LotVerdict;
  signerId: string;
  signerName: string;
  rationale: string;
  postJiraComment: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  ledger: AuditLedgerEntry[];
  verification: LedgerVerificationResult;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        ok: boolean;
        error?: string;
        ledger: AuditLedgerEntry[];
        verification: LedgerVerificationResult;
      }>('recordSignoff', payload);
    } catch {
      // Fall back locally
    }
  }
  const lot = findLotByKeyOrId(standaloneStore.lots, payload.lotOrIssueKey);
  const res = dispatchMcpTool(
    'record-qa-esign-attestation',
    {
      lotOrIssueKey: lot.lotId,
      verdict: payload.verdict,
      signerId: payload.signerId,
      signerName: payload.signerName,
      rationale: payload.rationale
    },
    {
      lots: standaloneStore.lots,
      ledgers: standaloneStore.ledgers,
      nowIso: new Date().toISOString()
    }
  );
  const ledger = standaloneStore.ledgers[lot.lotId] ?? [];
  return {
    ok: res.ok,
    error: res.error,
    ledger,
    verification: verifyLedgerChain(ledger)
  };
}

export async function generateQualityPacket(lotOrIssueKey: string): Promise<{
  lotId: string;
  markdown: string;
  adf: ReturnType<typeof exportQualityPacketAdf>;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        lotId: string;
        markdown: string;
        adf: ReturnType<typeof exportQualityPacketAdf>;
      }>('exportQualityPacket', { lotOrIssueKey });
    } catch {
      // Fall back locally
    }
  }
  const lot = findLotByKeyOrId(standaloneStore.lots, lotOrIssueKey);
  const ledger = standaloneStore.ledgers[lot.lotId] ?? [];
  const evaluation = evaluateLotCompliance(lot, ledger);
  const lineage = analyzeLotLineage(lot, 4);
  return {
    lotId: lot.lotId,
    markdown: exportQualityPacketMarkdown(evaluation, lineage, ledger),
    adf: exportQualityPacketAdf(evaluation, lineage, ledger)
  };
}
