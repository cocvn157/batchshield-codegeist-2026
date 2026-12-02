import {
  simulateLedgerTamper,
  verifyLedgerChain
} from '../../src/engine/auditLedger';
import { analyzeLotLineage } from '../../src/engine/lotLineage';
import { buildPlantAuditSummary } from '../../src/engine/mcpWorkbench';
import type {
  AuditLedgerEntry,
  ComplianceEvaluation,
  LineageAnalysis,
  LotRecord,
  LotVerdict,
  McpToolExecutionResult,
  McpToolName,
  WhatIfSimulationInput,
  WhatIfSimulationResult,
  WorkspaceState
} from '../../src/types';
import {
  executeMcpToolCall,
  fetchWorkspaceState,
  generateQualityPacket,
  runWhatIfSimulation,
  submitQaSignoff
} from './bridgeClient';
import {
  iconActivity,
  iconFileText,
  iconGitBranch,
  iconShieldCheck,
  iconSliders,
  iconTerminal,
  iconUsersCheck
} from './icons';
import { renderLineageSvg } from './lineageSvg';

type ActiveTab = 'release' | 'lineage' | 'radar';

interface UiState {
  workspace: WorkspaceState | null;
  activeTab: ActiveTab;
  activeLotId: string;
  simInput: WhatIfSimulationInput;
  simResult: WhatIfSimulationResult | null;
  lineageMaxTier: number;
  selectedLineageNodeId: string | null;
  plantFilter: string;
  plantSearch: string;
  selectedMcpTool: McpToolName;
  mcpResult: McpToolExecutionResult | null;
  tamperedLedgerPreview: AuditLedgerEntry[] | null;
  signoffMessage: { ok: boolean; text: string } | null;
  exportPreview: { kind: 'markdown' | 'adf'; content: string } | null;
  signoffForm: {
    verdict: LotVerdict;
    signerId: string;
    rationale: string;
    postJiraComment: boolean;
  };
}

const state: UiState = {
  workspace: null,
  activeTab: 'release',
  activeLotId: 'LOT-MED-409',
  simInput: {
    resolvedCapaIds: [],
    quarantinedSupplierLotIds: [],
    verifiedSopIds: [],
    reassignedQaApproverId: undefined,
    clearCleanroomExcursion: false
  },
  simResult: null,
  lineageMaxTier: 4,
  selectedLineageNodeId: null,
  plantFilter: 'ALL',
  plantSearch: '',
  selectedMcpTool: 'evaluate-lot-release',
  mcpResult: null,
  tamperedLedgerPreview: null,
  signoffMessage: null,
  exportPreview: null,
  signoffForm: {
    verdict: 'HOLD_QUARANTINE',
    signerId: 'acc-pvasquez-02',
    rationale: 'Verified quarantine boundary and independent QA review.',
    postJiraComment: false
  }
};

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verdictClass(verdict: LotVerdict): string {
  if (verdict === 'LOT_APPROVED') return 'verdict-approved';
  if (verdict === 'RECALL_ESCALATE') return 'verdict-recall';
  return 'verdict-hold';
}

function dotClass(verdict: LotVerdict): string {
  if (verdict === 'LOT_APPROVED') return 'dot-approved';
  if (verdict === 'RECALL_ESCALATE') return 'dot-recall';
  return 'dot-hold';
}

function getActiveLot(): LotRecord | null {
  if (!state.workspace) return null;
  return (
    state.workspace.lots.find((l) => l.lotId === state.activeLotId) ?? state.workspace.lots[0] ?? null
  );
}

function resetSimulationForLot(lot: LotRecord) {
  state.simInput = {
    resolvedCapaIds: [],
    quarantinedSupplierLotIds: [],
    verifiedSopIds: [],
    reassignedQaApproverId: undefined,
    clearCleanroomExcursion: false
  };
  state.simResult = null;
  state.tamperedLedgerPreview = null;
  state.signoffMessage = null;
  state.exportPreview = null;
  state.selectedLineageNodeId = lot.lineageNodes[0]?.id ?? null;
  state.signoffForm.signerId =
    lot.candidateApprovers[0]?.accountId ?? lot.deviationOwner.accountId;
}

async function refreshSimulation() {
  const lot = getActiveLot();
  if (!lot) return;
  state.simResult = await runWhatIfSimulation(lot.lotId, state.simInput);
  render();
}

async function selectLot(lotId: string) {
  state.activeLotId = lotId;
  const lot = getActiveLot();
  if (lot) {
    resetSimulationForLot(lot);
  }
  await refreshSimulation();
  const res = await executeMcpToolCall(state.selectedMcpTool, buildDefaultMcpArgs(state.selectedMcpTool));
  state.mcpResult = res;
  render();
}

function buildDefaultMcpArgs(tool: McpToolName): Record<string, unknown> {
  const lot = getActiveLot();
  const lotId = lot?.lotId ?? 'LOT-MED-409';
  if (tool === 'evaluate-lot-release') {
    return { lotOrIssueKey: lotId };
  }
  if (tool === 'trace-supplier-lot-impact') {
    return { lotOrIssueKey: lotId, maxTier: state.lineageMaxTier };
  }
  if (tool === 'audit-plant-deviations') {
    return { plantOrProjectKey: state.plantFilter === 'ALL' ? 'CAPA' : state.plantFilter, maxRecords: 10 };
  }
  const candidate = lot?.candidateApprovers[0];
  return {
    lotOrIssueKey: lotId,
    verdict: 'HOLD_QUARANTINE',
    signerId: candidate?.accountId ?? 'acc-pvasquez-02',
    signerName: candidate?.displayName ?? 'Priya Vasquez, CQA',
    rationale: 'Rovo MCP console pre-release inspection hold.'
  };
}

function renderReleaseView(lot: LotRecord, evaluation: ComplianceEvaluation): string {
  const sim = state.simResult;
  const displayedEval = sim ? sim.simulated : evaluation;
  const scoreDelta = sim ? sim.scoreDelta : 0;
  const containmentDelta = sim ? sim.containmentDeltaPct : 0;
  const clearedUnits = sim ? sim.exposedUnitsCleared : 0;

  const sod = displayedEval.sodCheck;
  const openCapas = lot.capas.filter((c) => c.state !== 'CLOSED');
  const suspectSuppliers = lot.supplierLots.filter((s) => s.quarantineState !== 'RELEASED' || !s.coaVerified);
  const unverifiedSops = lot.sops.filter((s) => !s.approved || s.revision !== s.expectedRevision || !s.ebrLinked);
  const hasCleanroomIssue =
    !lot.cleanroom.particulatePass ||
    !lot.cleanroom.microbialPass ||
    !lot.cleanroom.calibrationValid ||
    Boolean(lot.cleanroom.excursionNotes);

  const gatesHtml = displayedEval.gates
    .map((gate) => {
      const pct = Math.round((gate.score / gate.weight) * 100);
      const fillClass =
        gate.status === 'PASS' ? 'fill-pass' : gate.status === 'WARN' ? 'fill-warn' : 'fill-fail';
      const dotCls =
        gate.status === 'PASS' ? 'dot-pass' : gate.status === 'WARN' ? 'dot-warn' : 'dot-fail';
      return `
      <div class="gate-item">
        <div class="gate-row-top">
          <div class="gate-name">
            <span class="status-dot ${dotCls}"></span>
            <span>${esc(gate.name)}</span>
          </div>
          <div class="gate-score mono tabular">${gate.score} / ${gate.weight} pts</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${fillClass}" style="width: ${pct}%"></div>
        </div>
        <ul class="gate-findings">
          ${gate.findings.map((f) => `<li>${esc(f)}</li>`).join('')}
        </ul>
        <div class="citation-row">
          ${gate.citations.map((c) => `<span class="cite-chip">${esc(c)}</span>`).join('')}
        </div>
      </div>`;
    })
    .join('');

  return `
    <section class="summary-strip">
      <div class="stat-card">
        <div class="stat-label">Active manufacturing lot</div>
        <div class="stat-value" style="font-size: 16px">${esc(lot.productName)}</div>
        <div class="stat-sub">${esc(lot.lotId)} · Jira ${esc(lot.issueKey)} · ${esc(lot.plantName)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Release score</div>
        <div class="stat-value tabular">${displayedEval.score}<span style="font-size: 14px; color: #64748B; font-weight: 400"> / 100</span></div>
        <div class="stat-sub tabular">${scoreDelta > 0 ? `+${scoreDelta} simulated delta` : 'Baseline gate evaluation'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Batch size &amp; standards</div>
        <div class="stat-value tabular">${lot.batchSizeUnits.toLocaleString()} u</div>
        <div class="stat-sub">${lot.standards.map((s) => s.replace(/_/g, ' ')).join(' · ')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Regulatory verdict</div>
        <div><span class="verdict-pill ${verdictClass(displayedEval.verdict)}"><span class="status-dot ${dotClass(displayedEval.verdict)}"></span>${esc(displayedEval.verdict)}</span></div>
        <div class="stat-sub">${displayedEval.blockers.length} active compliance blocker(s)</div>
      </div>
    </section>

    <section class="two-col-main">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${iconShieldCheck()} 6-Gate Lot Release Breakdown</h2>
          <span class="card-meta mono">Deterministic 100-pt rubric</span>
        </div>

        <div class="sod-banner ${sod.compliant ? 'sod-ok' : 'sod-bad'}">
          <div class="sod-title">
            ${iconUsersCheck()}
            <span>Teamwork Graph Dual-Signatory Separation-of-Duties: ${sod.compliant ? 'Compliant' : 'Conflict detected'}</span>
          </div>
          <div class="sod-detail">
            Deviation owner: <strong>${esc(sod.deviationOwnerName)}</strong> (<span class="mono">${esc(sod.deviationOwnerId)}</span>) ·
            QA approver: <strong>${esc(sod.qaApproverName ?? 'Unassigned')}</strong>
            ${sod.conflictReason ? `— ${esc(sod.conflictReason)}` : ''}
          </div>
        </div>

        <div class="gate-list">${gatesHtml}</div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${iconSliders()} CAPA &amp; Quarantine What-If Simulator</h2>
          <button type="button" class="btn" id="btn-reset-sim">Reset</button>
        </div>

        <div class="sim-delta-grid">
          <div class="delta-box">
            <div class="delta-label">Score shift</div>
            <div class="delta-val tabular ${scoreDelta > 0 ? 'delta-pos' : ''}">${scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts</div>
          </div>
          <div class="delta-box">
            <div class="delta-label">Containment</div>
            <div class="delta-val tabular ${containmentDelta > 0 ? 'delta-pos' : ''}">${containmentDelta >= 0 ? `+${containmentDelta}` : containmentDelta}%</div>
          </div>
          <div class="delta-box">
            <div class="delta-label">Units cleared</div>
            <div class="delta-val tabular ${clearedUnits > 0 ? 'delta-pos' : ''}">${clearedUnits.toLocaleString()}</div>
          </div>
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Remediate open CAPAs</h3>
          ${
            openCapas.length === 0
              ? `<div class="card-meta">No open CAPAs remaining on this lot.</div>`
              : openCapas
                  .map(
                    (c) => `
                <label class="sim-check-row">
                  <input type="checkbox" class="sim-capa-cb" data-capa-id="${esc(c.id)}" ${
                    state.simInput.resolvedCapaIds.includes(c.id) ? 'checked' : ''
                  } />
                  <div class="sim-check-main">
                    <div class="sim-check-title">${esc(c.id)} · ${esc(c.title)}</div>
                    <div class="sim-check-meta">${esc(c.severity)} · ${c.slaHoursRemaining}h SLA remaining</div>
                  </div>
                </label>`
                  )
                  .join('')
          }
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Quarantine &amp; verify supplier lots</h3>
          ${
            suspectSuppliers.length === 0
              ? `<div class="card-meta">All supplier lots verified and cleared.</div>`
              : suspectSuppliers
                  .map(
                    (s) => `
                <label class="sim-check-row">
                  <input type="checkbox" class="sim-sup-cb" data-sup-id="${esc(s.id)}" ${
                    state.simInput.quarantinedSupplierLotIds.includes(s.id) ? 'checked' : ''
                  } />
                  <div class="sim-check-main">
                    <div class="sim-check-title">${esc(s.id)} · ${esc(s.materialName)}</div>
                    <div class="sim-check-meta">${esc(s.quarantineState)} · ${s.affectedUnits.toLocaleString()} units</div>
                  </div>
                </label>`
                  )
                  .join('')
          }
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Confluence SOP &amp; cleanroom evidence</h3>
          ${unverifiedSops
            .map(
              (s) => `
              <label class="sim-check-row">
                <input type="checkbox" class="sim-sop-cb" data-sop-id="${esc(s.id)}" ${
                  state.simInput.verifiedSopIds.includes(s.id) ? 'checked' : ''
                } />
                <div class="sim-check-main">
                  <div class="sim-check-title">Approve &amp; link ${esc(s.id)} (${esc(s.expectedRevision)})</div>
                  <div class="sim-check-meta">Confluence ${esc(s.confluencePageId)}</div>
                </div>
              </label>`
            )
            .join('')}
          ${
            hasCleanroomIssue
              ? `
              <label class="sim-check-row">
                <input type="checkbox" id="sim-cleanroom-cb" ${
                  state.simInput.clearCleanroomExcursion ? 'checked' : ''
                } />
                <div class="sim-check-main">
                  <div class="sim-check-title">Clear cleanroom excursion &amp; renew metrology calibration</div>
                  <div class="sim-check-meta">${esc(lot.cleanroom.isoClass)}</div>
                </div>
              </label>`
              : ''
          }
          ${
            !evaluation.sodCheck.compliant && lot.candidateApprovers.length > 0
              ? `
              <label class="sim-check-row">
                <input type="checkbox" id="sim-sod-cb" data-approver-id="${esc(
                  lot.candidateApprovers[0].accountId
                )}" ${state.simInput.reassignedQaApproverId ? 'checked' : ''} />
                <div class="sim-check-main">
                  <div class="sim-check-title">Assign independent QA approver: ${esc(
                    lot.candidateApprovers[0].displayName
                  )}</div>
                  <div class="sim-check-meta">Resolves Teamwork Graph Separation-of-Duties conflict</div>
                </div>
              </label>`
              : ''
          }
        </div>
      </div>
    </section>
  `;
}

function renderLineageView(lot: LotRecord): string {
  const lineage: LineageAnalysis = analyzeLotLineage(lot, state.lineageMaxTier);
  const selectedNode =
    lineage.nodes.find((n) => n.id === state.selectedLineageNodeId) ?? lineage.nodes[0] ?? null;

  const incoming = selectedNode
    ? lineage.edges.filter((e) => e.to === selectedNode.id)
    : [];
  const outgoing = selectedNode
    ? lineage.edges.filter((e) => e.from === selectedNode.id)
    : [];

  return `
    <section class="summary-strip">
      <div class="stat-card">
        <div class="stat-label">Total exposed units</div>
        <div class="stat-value tabular">${lineage.totalExposedUnits.toLocaleString()}</div>
        <div class="stat-sub">Finished &amp; shipped recall scope</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Quarantined units</div>
        <div class="stat-value tabular">${lineage.quarantinedUnits.toLocaleString()}</div>
        <div class="stat-sub">Held in cage / isolated</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Uncontained shipped</div>
        <div class="stat-value tabular" style="color: ${
          lineage.uncontainedShippedUnits > 0 ? '#DC2626' : '#0D9488'
        }">${lineage.uncontainedShippedUnits.toLocaleString()}</div>
        <div class="stat-sub">${lineage.criticalShipmentsAffected} critical clinic shipment(s)</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Containment &amp; recall SLA</div>
        <div class="stat-value tabular">${lineage.containmentPct}%</div>
        <div class="stat-sub mono">${esc(lineage.recallSlaTier)} · Cycle-safe BFS</div>
      </div>
    </section>

    <section class="lineage-layout">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${iconGitBranch()} 4-Tier Supplier-to-Hospital Recall Lineage</h2>
          <div class="flex-row-gap">
            <label for="tier-depth-select" class="lot-select-label">Max tier</label>
            <select id="tier-depth-select" class="select-input">
              <option value="1" ${state.lineageMaxTier === 1 ? 'selected' : ''}>Tier 1 (Supplier)</option>
              <option value="2" ${state.lineageMaxTier === 2 ? 'selected' : ''}>Tier 2 (Sub-Assembly)</option>
              <option value="3" ${state.lineageMaxTier === 3 ? 'selected' : ''}>Tier 3 (Finished Lot)</option>
              <option value="4" ${state.lineageMaxTier === 4 ? 'selected' : ''}>Tier 4 (All Shipments)</option>
            </select>
          </div>
        </div>
        <div class="svg-frame">
          ${renderLineageSvg(lineage, selectedNode?.id ?? null)}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Node inspector</h2>
          <span class="card-meta mono">${selectedNode ? esc(selectedNode.id) : 'None'}</span>
        </div>
        ${
          selectedNode
            ? `
            <div class="stack-gap" style="gap: 10px">
              <div>
                <div class="stat-label">Tier ${selectedNode.tierNumber} · ${esc(selectedNode.tier.replace(/_/g, ' '))}</div>
                <div style="font-weight: 600; font-size: 15px">${esc(selectedNode.label)}</div>
              </div>
              <div class="delta-box">
                <div class="delta-label">Partner / location</div>
                <div style="font-weight: 500">${esc(selectedNode.facilityOrPartner)}</div>
              </div>
              <div class="delta-box">
                <div class="delta-label">Unit quantity &amp; status</div>
                <div class="mono" style="font-weight: 600">${selectedNode.unitCount.toLocaleString()} units · ${esc(selectedNode.status)}</div>
              </div>
              <div>
                <div class="sim-section-title">Upstream links (${incoming.length})</div>
                ${
                  incoming.length === 0
                    ? '<div class="card-meta">Root supplier lot node</div>'
                    : incoming
                        .map(
                          (e) =>
                            `<div class="cite-chip" style="margin-bottom: 4px">${esc(e.from)} --${esc(e.relation)}--> ${esc(e.to)}</div>`
                        )
                        .join('')
                }
              </div>
              <div>
                <div class="sim-section-title">Downstream links (${outgoing.length})</div>
                ${
                  outgoing.length === 0
                    ? '<div class="card-meta">Terminal shipment destination</div>'
                    : outgoing
                        .map(
                          (e) =>
                            `<div class="cite-chip" style="margin-bottom: 4px">${esc(e.from)} --${esc(e.relation)}--> ${esc(e.to)}</div>`
                        )
                        .join('')
                }
              </div>
            </div>
          `
            : '<div class="card-meta">Click any node in the schematic to inspect lineage edges.</div>'
        }
      </div>
    </section>
  `;
}

function renderRadarMcpLedgerView(
  ws: WorkspaceState,
  lot: LotRecord,
  evaluation: ComplianceEvaluation
): string {
  const allSummaries = buildPlantAuditSummary(ws.lots, ws.ledgers, state.plantFilter);
  const query = state.plantSearch.trim().toLowerCase();
  const filteredRows = query
    ? allSummaries.filter(
        (r) =>
          r.lotId.toLowerCase().includes(query) ||
          r.issueKey.toLowerCase().includes(query) ||
          r.productName.toLowerCase().includes(query) ||
          r.plantId.toLowerCase().includes(query)
      )
    : allSummaries;

  const baseLedger = ws.ledgers[lot.lotId] ?? [];
  const activeLedger = state.tamperedLedgerPreview ?? baseLedger;
  const verification = verifyLedgerChain(activeLedger);

  const mcpTools: McpToolName[] = [
    'evaluate-lot-release',
    'trace-supplier-lot-impact',
    'audit-plant-deviations',
    'record-qa-esign-attestation'
  ];

  const candidateOptions = [
    ...lot.candidateApprovers,
    {
      accountId: lot.deviationOwner.accountId,
      displayName: `${lot.deviationOwner.displayName} (Deviation Owner — SoD test)`,
      role: 'DEVIATION_OWNER' as const,
      teamName: lot.deviationOwner.teamName,
      teamId: lot.deviationOwner.teamId
    }
  ];

  return `
    <div class="stack-gap">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${iconActivity()} Plant Quality &amp; Deviation Radar</h2>
          <div class="flex-row-gap">
            <select id="plant-filter-select" class="select-input">
              <option value="ALL" ${state.plantFilter === 'ALL' ? 'selected' : ''}>All plants</option>
              <option value="MED-PLANT-01" ${state.plantFilter === 'MED-PLANT-01' ? 'selected' : ''}>MED-PLANT-01</option>
              <option value="PHM-COLD-02" ${state.plantFilter === 'PHM-COLD-02' ? 'selected' : ''}>PHM-COLD-02</option>
              <option value="AUTO-PWR-03" ${state.plantFilter === 'AUTO-PWR-03' ? 'selected' : ''}>AUTO-PWR-03</option>
            </select>
            <input id="plant-search-input" type="text" class="text-input" placeholder="Search lot, Jira key, product" value="${esc(state.plantSearch)}" />
          </div>
        </div>
        <div class="radar-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Lot ID</th>
                <th>Jira Key</th>
                <th>Plant</th>
                <th>Product</th>
                <th>Score</th>
                <th>Verdict</th>
                <th>Uncontained</th>
                <th>SoD</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRows
                .map(
                  (row) => `
                <tr class="${row.lotId === lot.lotId ? 'row-selected' : ''}" data-select-lot="${esc(row.lotId)}">
                  <td class="mono">${esc(row.lotId)}</td>
                  <td class="mono">${esc(row.issueKey)}</td>
                  <td class="mono">${esc(row.plantId)}</td>
                  <td>${esc(row.productName)}</td>
                  <td class="mono tabular">${row.score}/100</td>
                  <td><span class="verdict-pill ${verdictClass(row.verdict)}">${esc(row.verdict)}</span></td>
                  <td class="mono tabular">${row.uncontainedShippedUnits.toLocaleString()} u (${row.containmentPct}%)</td>
                  <td>${row.sodCompliant ? 'Pass' : 'Conflict'}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="mcp-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${iconTerminal()} Rovo &amp; Atlassian MCP Workbench</h2>
            <span class="card-meta mono">4 Forge action tools</span>
          </div>
          <div class="flex-row-gap" style="margin-bottom: 12px">
            <select id="mcp-tool-select" class="select-input" style="flex: 1">
              ${mcpTools
                .map(
                  (t) => `<option value="${t}" ${state.selectedMcpTool === t ? 'selected' : ''}>${t}</option>`
                )
                .join('')}
            </select>
            <button type="button" class="btn btn-primary" id="btn-run-mcp">Execute tool</button>
          </div>
          ${
            state.mcpResult
              ? `
            <div class="trace-list" style="margin-bottom: 12px">
              ${state.mcpResult.reasoningTrace
                .map(
                  (step) => `
                <div class="trace-step">
                  <div class="trace-step-head">
                    <span>Step ${step.step} · ${esc(step.phase)}</span>
                    <span class="mono">${step.citations.slice(0, 2).map(esc).join(', ')}</span>
                  </div>
                  <div style="font-size: 12px; color: #334155">${esc(step.summary)}</div>
                </div>`
                )
                .join('')}
            </div>
            <pre class="code-pre">${esc(JSON.stringify(state.mcpResult.payload, null, 2))}</pre>
          `
              : '<div class="card-meta">Select a tool and run it to inspect the 5-step grounded regulatory trace.</div>'
          }
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${iconFileText()} 21 CFR Part 11 SHA-256 Audit Ledger</h2>
            <div class="flex-row-gap">
              <button type="button" class="btn" id="btn-export-md">Export Markdown</button>
              <button type="button" class="btn" id="btn-export-adf">Export Jira ADF</button>
              ${
                state.tamperedLedgerPreview
                  ? '<button type="button" class="btn btn-primary" id="btn-restore-ledger">Restore verified chain</button>'
                  : '<button type="button" class="btn btn-danger" id="btn-tamper-drill">Tamper verification drill</button>'
              }
            </div>
          </div>

          <div class="alert-banner ${verification.valid ? 'alert-ok' : 'alert-err'}">
            ${
              verification.valid
                ? `Hash chain verified across ${verification.checkedCount} entry(s). Head SHA-256: <span class="mono">${esc(verification.headHash.slice(0, 24))}...</span>`
                : `Integrity alert: ${esc(verification.failureReason ?? 'Hash mismatch')} — Expected <span class="mono">${esc(verification.expectedHash?.slice(0, 14) ?? '')}</span>, actual <span class="mono">${esc(verification.actualHash?.slice(0, 14) ?? '')}</span>`
            }
          </div>

          ${
            state.signoffMessage
              ? `<div class="alert-banner ${state.signoffMessage.ok ? 'alert-ok' : 'alert-err'}">${esc(state.signoffMessage.text)}</div>`
              : ''
          }

          <form id="esign-form" class="ledger-form">
            <div>
              <label class="lot-select-label" for="esign-signer">Signatory</label>
              <select id="esign-signer" class="select-input" style="width: 100%; margin-top: 4px">
                ${candidateOptions
                  .map(
                    (c) =>
                      `<option value="${esc(c.accountId)}" ${
                        state.signoffForm.signerId === c.accountId ? 'selected' : ''
                      }>${esc(c.displayName)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div>
              <label class="lot-select-label" for="esign-verdict">Verdict</label>
              <select id="esign-verdict" class="select-input" style="width: 100%; margin-top: 4px">
                <option value="HOLD_QUARANTINE" ${state.signoffForm.verdict === 'HOLD_QUARANTINE' ? 'selected' : ''}>HOLD_QUARANTINE</option>
                <option value="LOT_APPROVED" ${state.signoffForm.verdict === 'LOT_APPROVED' ? 'selected' : ''}>LOT_APPROVED</option>
                <option value="RECALL_ESCALATE" ${state.signoffForm.verdict === 'RECALL_ESCALATE' ? 'selected' : ''}>RECALL_ESCALATE</option>
              </select>
            </div>
            <div style="display: flex; align-items: flex-end">
              <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer">
                <input type="checkbox" id="esign-jira-cb" ${state.signoffForm.postJiraComment ? 'checked' : ''} />
                Post ADF comment to ${esc(evaluation.issueKey)}
              </label>
            </div>
            <div class="ledger-form-full flex-row-gap">
              <input id="esign-rationale" type="text" class="text-input" style="flex: 1" value="${esc(state.signoffForm.rationale)}" placeholder="21 CFR Part 11 attestation rationale" />
              <button type="submit" class="btn btn-primary">Record e-Sign</button>
            </div>
          </form>

          <div class="radar-table-wrap" style="margin-bottom: 12px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Signer</th>
                  <th>Verdict</th>
                  <th>Rationale</th>
                  <th>SHA-256 Digest</th>
                </tr>
              </thead>
              <tbody>
                ${activeLedger
                  .map(
                    (entry) => `
                  <tr>
                    <td class="mono tabular">${entry.sequence}</td>
                    <td>${esc(entry.signerName)}</td>
                    <td><span class="verdict-pill ${verdictClass(entry.verdict)}">${esc(entry.verdict)}</span></td>
                    <td>${esc(entry.rationale)}</td>
                    <td class="mono">${esc(entry.entryHash.slice(0, 16))}...</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          ${
            state.exportPreview
              ? `
            <div>
              <div class="card-header" style="margin-bottom: 6px">
                <span class="sim-section-title" style="margin: 0">${
                  state.exportPreview.kind === 'markdown'
                    ? 'Exported Quality Dossier (Markdown)'
                    : 'Exported Jira ADF v1 Packet (JSON)'
                }</span>
                <button type="button" class="btn" id="btn-close-export">Close</button>
              </div>
              <pre class="code-pre">${esc(state.exportPreview.content)}</pre>
            </div>`
              : ''
          }
        </div>
      </section>
    </div>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root || !state.workspace) return;

  const ws = state.workspace;
  const lot = getActiveLot();
  if (!lot) return;

  const evaluation = ws.evaluations[lot.lotId];
  const displayedEval = state.simResult ? state.simResult.simulated : evaluation;

  root.innerHTML = `
    <header class="top-header">
      <div class="brand-group">
        <div class="brand-mark">${iconShieldCheck()}</div>
        <div class="brand-titles">
          <div class="brand-name">BatchShield QA</div>
          <div class="brand-sub">Regulated lot release, 4-tier recall lineage &amp; 21 CFR Part 11 console</div>
        </div>
      </div>

      <div class="header-controls">
        <div class="lot-select-wrap">
          <label class="lot-select-label" for="header-lot-select">Lot fixture</label>
          <select id="header-lot-select" class="select-input">
            ${ws.lots
              .map(
                (l) =>
                  `<option value="${esc(l.lotId)}" ${l.lotId === lot.lotId ? 'selected' : ''}>${esc(l.lotId)} · ${esc(l.productName.split('(')[0].trim())}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="score-pill tabular">
          <span>Score ${displayedEval.score}/100</span>
          <span class="verdict-pill ${verdictClass(displayedEval.verdict)}">${esc(displayedEval.verdict)}</span>
        </div>

        <div class="mode-badge">
          <span class="status-dot ${ws.mode === 'forge-live' ? 'dot-pass' : 'dot-warn'}"></span>
          <span>${ws.mode === 'forge-live' ? 'Jira Forge Live' : 'Standalone Engine'}</span>
        </div>
      </div>
    </header>

    <nav class="nav-bar" aria-label="Primary views">
      <div class="nav-tabs" role="tablist">
        <button type="button" class="nav-tab ${state.activeTab === 'release' ? 'active' : ''}" data-tab="release">
          ${iconShieldCheck()} Lot Release &amp; What-If
        </button>
        <button type="button" class="nav-tab ${state.activeTab === 'lineage' ? 'active' : ''}" data-tab="lineage">
          ${iconGitBranch()} Recall Lineage Graph
        </button>
        <button type="button" class="nav-tab ${state.activeTab === 'radar' ? 'active' : ''}" data-tab="radar">
          ${iconActivity()} Plant Radar, MCP &amp; 21 CFR Ledger
        </button>
      </div>
      <div class="card-meta mono">Jira ${esc(lot.issueKey)} · ${esc(lot.plantId)}</div>
    </nav>

    <main>
      ${
        state.activeTab === 'release'
          ? renderReleaseView(lot, evaluation)
          : state.activeTab === 'lineage'
            ? renderLineageView(lot)
            : renderRadarMcpLedgerView(ws, lot, evaluation)
      }
    </main>
  `;

  bindEvents(lot);
}

function bindEvents(lot: LotRecord) {
  document.getElementById('header-lot-select')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    void selectLot(val);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab as ActiveTab;
      render();
    });
  });

  // View 1 What-If controls
  document.getElementById('btn-reset-sim')?.addEventListener('click', () => {
    resetSimulationForLot(lot);
    void refreshSimulation();
  });

  document.querySelectorAll<HTMLInputElement>('.sim-capa-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.capaId!;
      const set = new Set(state.simInput.resolvedCapaIds);
      if (cb.checked) set.add(id);
      else set.delete(id);
      state.simInput.resolvedCapaIds = [...set];
      void refreshSimulation();
    });
  });

  document.querySelectorAll<HTMLInputElement>('.sim-sup-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.supId!;
      const set = new Set(state.simInput.quarantinedSupplierLotIds);
      if (cb.checked) set.add(id);
      else set.delete(id);
      state.simInput.quarantinedSupplierLotIds = [...set];
      void refreshSimulation();
    });
  });

  document.querySelectorAll<HTMLInputElement>('.sim-sop-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.sopId!;
      const set = new Set(state.simInput.verifiedSopIds);
      if (cb.checked) set.add(id);
      else set.delete(id);
      state.simInput.verifiedSopIds = [...set];
      void refreshSimulation();
    });
  });

  document.getElementById('sim-cleanroom-cb')?.addEventListener('change', (e) => {
    state.simInput.clearCleanroomExcursion = (e.target as HTMLInputElement).checked;
    void refreshSimulation();
  });

  document.getElementById('sim-sod-cb')?.addEventListener('change', (e) => {
    const cb = e.target as HTMLInputElement;
    state.simInput.reassignedQaApproverId = cb.checked ? cb.dataset.approverId : undefined;
    void refreshSimulation();
  });

  // View 2 Lineage controls
  document.getElementById('tier-depth-select')?.addEventListener('change', (e) => {
    state.lineageMaxTier = Number((e.target as HTMLSelectElement).value);
    render();
  });

  document.querySelectorAll<SVGGElement>('.lineage-node-rect').forEach((nodeEl) => {
    nodeEl.addEventListener('click', () => {
      state.selectedLineageNodeId = nodeEl.dataset.nodeId ?? null;
      render();
    });
  });

  // View 3 Radar, MCP & Ledger controls
  document.getElementById('plant-filter-select')?.addEventListener('change', (e) => {
    state.plantFilter = (e.target as HTMLSelectElement).value;
    render();
  });

  document.getElementById('plant-search-input')?.addEventListener('input', (e) => {
    state.plantSearch = (e.target as HTMLInputElement).value;
    render();
  });

  document.querySelectorAll<HTMLTableRowElement>('[data-select-lot]').forEach((row) => {
    row.addEventListener('click', () => {
      const lotId = row.dataset.selectLot;
      if (lotId) void selectLot(lotId);
    });
  });

  document.getElementById('mcp-tool-select')?.addEventListener('change', (e) => {
    state.selectedMcpTool = (e.target as HTMLSelectElement).value as McpToolName;
  });

  document.getElementById('btn-run-mcp')?.addEventListener('click', async () => {
    const args = buildDefaultMcpArgs(state.selectedMcpTool);
    state.mcpResult = await executeMcpToolCall(state.selectedMcpTool, args);
    if (state.selectedMcpTool === 'record-qa-esign-attestation' && state.mcpResult.ok) {
      state.workspace = await fetchWorkspaceState(lot.lotId);
    }
    render();
  });

  document.getElementById('btn-tamper-drill')?.addEventListener('click', () => {
    const base = state.workspace?.ledgers[lot.lotId] ?? [];
    if (base.length > 0) {
      state.tamperedLedgerPreview = simulateLedgerTamper(
        base,
        0,
        'TAMPERED RATIONALE: unauthorized post-release edit'
      );
      render();
    }
  });

  document.getElementById('btn-restore-ledger')?.addEventListener('click', () => {
    state.tamperedLedgerPreview = null;
    render();
  });

  document.getElementById('btn-export-md')?.addEventListener('click', async () => {
    const pkt = await generateQualityPacket(lot.lotId);
    state.exportPreview = { kind: 'markdown', content: pkt.markdown };
    render();
  });

  document.getElementById('btn-export-adf')?.addEventListener('click', async () => {
    const pkt = await generateQualityPacket(lot.lotId);
    state.exportPreview = { kind: 'adf', content: JSON.stringify(pkt.adf, null, 2) };
    render();
  });

  document.getElementById('btn-close-export')?.addEventListener('click', () => {
    state.exportPreview = null;
    render();
  });

  document.getElementById('esign-signer')?.addEventListener('change', (e) => {
    state.signoffForm.signerId = (e.target as HTMLSelectElement).value;
  });
  document.getElementById('esign-verdict')?.addEventListener('change', (e) => {
    state.signoffForm.verdict = (e.target as HTMLSelectElement).value as LotVerdict;
  });
  document.getElementById('esign-jira-cb')?.addEventListener('change', (e) => {
    state.signoffForm.postJiraComment = (e.target as HTMLInputElement).checked;
  });
  document.getElementById('esign-rationale')?.addEventListener('input', (e) => {
    state.signoffForm.rationale = (e.target as HTMLInputElement).value;
  });

  document.getElementById('esign-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const signerId = state.signoffForm.signerId;
    const allUsers = [...lot.candidateApprovers, lot.deviationOwner];
    const userObj = allUsers.find((u) => u.accountId === signerId) ?? lot.deviationOwner;
    const res = await submitQaSignoff({
      lotOrIssueKey: lot.lotId,
      verdict: state.signoffForm.verdict,
      signerId: userObj.accountId,
      signerName: userObj.displayName,
      rationale: state.signoffForm.rationale,
      postJiraComment: state.signoffForm.postJiraComment
    });
    if (res.ok) {
      state.tamperedLedgerPreview = null;
      state.workspace = await fetchWorkspaceState(lot.lotId);
      state.signoffMessage = {
        ok: true,
        text: `Recorded 21 CFR Part 11 ${state.signoffForm.verdict} entry #${res.ledger.length} (SHA-256 verified).`
      };
    } else {
      state.signoffMessage = {
        ok: false,
        text: res.error ?? 'Electronic attestation rejected.'
      };
    }
    render();
  });
}

async function bootstrap() {
  const ws = await fetchWorkspaceState();
  state.workspace = ws;
  state.activeLotId = ws.activeLotId;
  const lot = getActiveLot();
  if (lot) {
    resetSimulationForLot(lot);
    state.simResult = await runWhatIfSimulation(lot.lotId, state.simInput);
    state.mcpResult = await executeMcpToolCall(
      state.selectedMcpTool,
      buildDefaultMcpArgs(state.selectedMcpTool)
    );
  }
  render();
}

void bootstrap();
