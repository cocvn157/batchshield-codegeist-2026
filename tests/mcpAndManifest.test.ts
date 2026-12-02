import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BATCHSHIELD_FIXTURES, buildInitialLedgers } from '../src/data/fixtures';
import { verifyLedgerChain } from '../src/engine/auditLedger';
import { buildPlantAuditSummary, dispatchMcpTool } from '../src/engine/mcpWorkbench';
import {
  auditPlantDeviationsAction,
  evaluateLotReleaseAction,
  recordQaEsignAttestationAction,
  traceSupplierLotImpactAction
} from '../src/handlers/rovoActions';

const rootDir = path.resolve(__dirname, '..', '..');

describe('Rovo/MCP Workbench, Forge Actions & Manifest Integrity', () => {
  it('dispatches evaluate-lot-release with 5-step grounded regulatory trace', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const res = dispatchMcpTool(
      'evaluate-lot-release',
      { lotOrIssueKey: 'LOT-MED-409' },
      { lots: structuredClone(BATCHSHIELD_FIXTURES), ledgers }
    );
    assert.equal(res.ok, true);
    assert.equal(res.reasoningTrace.length, 5);
    assert.ok(res.reasoningTrace[0].citations.includes('LOT-MED-409'));
  });

  it('dispatches trace-supplier-lot-impact with 4-tier lineage payload', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const res = dispatchMcpTool(
      'trace-supplier-lot-impact',
      { lotOrIssueKey: 'CAPA-218', maxTier: 4 },
      { lots: structuredClone(BATCHSHIELD_FIXTURES), ledgers }
    );
    assert.equal(res.ok, true);
    assert.equal(res.reasoningTrace.length, 5);
    const payload = res.payload as { uncontainedShippedUnits: number; recallSlaTier: string };
    assert.equal(payload.uncontainedShippedUnits, 2600);
    assert.equal(payload.recallSlaTier, 'CLASS_I_24H');
  });

  it('dispatches audit-plant-deviations and ranks lowest-score lots first', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const summary = buildPlantAuditSummary(BATCHSHIELD_FIXTURES, ledgers, 'ALL');
    assert.equal(summary.length, 4);
    assert.equal(summary[0].lotId, 'LOT-PHM-218');
    assert.equal(summary[summary.length - 1].lotId, 'LOT-AUTO-771');

    const medOnly = buildPlantAuditSummary(BATCHSHIELD_FIXTURES, ledgers, 'MED-PLANT-01');
    assert.equal(medOnly.length, 2);
    assert.ok(medOnly.every((item) => item.plantId === 'MED-PLANT-01'));
  });

  it('strictly blocks record-qa-esign-attestation self-approval for LOT_APPROVED', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const beforeLen = ledgers['LOT-MED-409'].length;
    const res = dispatchMcpTool(
      'record-qa-esign-attestation',
      {
        lotOrIssueKey: 'LOT-MED-409',
        verdict: 'LOT_APPROVED',
        signerId: 'acc-mchen-01',
        signerName: 'Dr. Marcus Chen',
        rationale: 'Attempting self-approval'
      },
      { lots: structuredClone(BATCHSHIELD_FIXTURES), ledgers }
    );
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('21 CFR SoD Violation'));
    assert.equal(ledgers['LOT-MED-409'].length, beforeLen);
  });

  it('records valid independent QA e-sign attestation and preserves hash chain', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const res = dispatchMcpTool(
      'record-qa-esign-attestation',
      {
        lotOrIssueKey: 'LOT-MED-409',
        verdict: 'HOLD_QUARANTINE',
        signerId: 'acc-pvasquez-02',
        signerName: 'Priya Vasquez, CQA',
        rationale: 'Extended EO cycle quarantine verified.'
      },
      { lots: structuredClone(BATCHSHIELD_FIXTURES), ledgers }
    );
    assert.equal(res.ok, true);
    assert.equal(res.reasoningTrace.length, 5);
    assert.equal(ledgers['LOT-MED-409'].length, 2);
    assert.equal(verifyLedgerChain(ledgers['LOT-MED-409']).valid, true);
  });

  it('rejects record-qa-esign-attestation with empty rationale or signer', () => {
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const res = dispatchMcpTool(
      'record-qa-esign-attestation',
      {
        lotOrIssueKey: 'LOT-MED-409',
        verdict: 'HOLD_QUARANTINE',
        signerId: '',
        signerName: '',
        rationale: ''
      },
      { lots: structuredClone(BATCHSHIELD_FIXTURES), ledgers }
    );
    assert.equal(res.ok, false);
  });

  it('executes exported Forge Rovo action handlers cleanly in standalone fallback', async () => {
    const evalRes = await evaluateLotReleaseAction({ lotOrIssueKey: 'LOT-AUTO-771' });
    assert.equal(evalRes.ok, true);

    const traceRes = await traceSupplierLotImpactAction({ lotOrIssueKey: 'LOT-MED-409', maxTier: 4 });
    assert.equal(traceRes.ok, true);

    const auditRes = await auditPlantDeviationsAction({ plantOrProjectKey: 'CAPA', maxRecords: 5 });
    assert.equal(auditRes.ok, true);

    const signRes = await recordQaEsignAttestationAction({
      lotOrIssueKey: 'LOT-MED-512',
      verdict: 'HOLD_QUARANTINE',
      signerId: 'acc-pvasquez-02',
      signerName: 'Priya Vasquez, CQA',
      rationale: 'Action handler integration check',
      postJiraComment: false
    });
    assert.equal(signRes.ok, true);
  });

  it('declares all required Forge modules, skills, and permissions in manifest.yml', () => {
    const manifest = fs.readFileSync(path.join(rootDir, 'manifest.yml'), 'utf8');
    assert.ok(manifest.includes('name: nodejs22.x'));
    assert.ok(manifest.includes('jira:issuePanel:'));
    assert.ok(manifest.includes('jira:projectPage:'));
    assert.ok(manifest.includes('rovo:agent:'));
    assert.ok(manifest.includes('rovo:skill:'));
    assert.ok(manifest.includes('rovo:mcp:'));
    assert.ok(manifest.includes('evaluate-lot-release'));
    assert.ok(manifest.includes('trace-supplier-lot-impact'));
    assert.ok(manifest.includes('audit-plant-deviations'));
    assert.ok(manifest.includes('record-qa-esign-attestation'));
    assert.ok(manifest.includes('read:graph:user:atlassian'));
  });

  it('enforces unslop SVG and favicon requirements across static/src UI sources', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'static', 'src', 'index.html'), 'utf8');
    const lineageSvgTs = fs.readFileSync(path.join(rootDir, 'static', 'src', 'lineageSvg.ts'), 'utf8');
    const iconsTs = fs.readFileSync(path.join(rootDir, 'static', 'src', 'icons.ts'), 'utf8');
    const iconSvg = fs.readFileSync(path.join(rootDir, 'static', 'src', 'icon.svg'), 'utf8');

    assert.ok(indexHtml.includes('data:image/svg+xml'));
    assert.equal(lineageSvgTs.includes('height="auto"'), false);
    assert.equal(iconsTs.includes('height="auto"'), false);
    assert.equal(iconSvg.includes('height="auto"'), false);
    assert.ok(lineageSvgTs.includes('width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"'));
  });
});
