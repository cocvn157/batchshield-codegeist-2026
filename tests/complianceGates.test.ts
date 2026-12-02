import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BATCHSHIELD_FIXTURES, buildInitialLedgers, findLotByKeyOrId } from '../src/data/fixtures';
import { evaluateLotCompliance, evaluateSeparationOfDuties } from '../src/engine/complianceGates';
import { buildLedgerChain, simulateLedgerTamper } from '../src/engine/auditLedger';
import type { LotRecord } from '../src/types';

function cloneLot(lot: LotRecord): LotRecord {
  return structuredClone(lot);
}

describe('Compliance Gates & Teamwork Graph SoD Engine', () => {
  const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);

  it('weights across all 6 gates sum strictly to 100 points', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.gates.length, 6);
    const totalWeight = result.gates.reduce((sum, g) => sum + g.weight, 0);
    assert.equal(totalWeight, 100);
  });

  it('evaluates LOT-MED-409 as HOLD_QUARANTINE with critical CAPA and SoD conflict', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.verdict, 'HOLD_QUARANTINE');
    assert.equal(result.sodCheck.compliant, false);
    assert.equal(result.gates[4].score, 0);
    assert.equal(result.gates[4].status, 'FAIL');
    assert.ok(result.criticalOpenCapas >= 1);
  });

  it('evaluates LOT-PHM-218 as RECALL_ESCALATE due to cold-chain excursion & active recall flag', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-PHM-218');
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.verdict, 'RECALL_ESCALATE');
    assert.ok(result.score < 50);
    assert.equal(result.sodCheck.compliant, true);
  });

  it('evaluates LOT-AUTO-771 as LOT_APPROVED with score >= 85 and SoD pass', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.verdict, 'LOT_APPROVED');
    assert.ok(result.score >= 85);
    assert.equal(result.sodCheck.compliant, true);
    assert.equal(result.criticalOpenCapas, 0);
  });

  it('evaluates LOT-MED-512 as HOLD_QUARANTINE while awaiting CoA & CAPA containment', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-512');
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.verdict, 'HOLD_QUARANTINE');
    assert.equal(result.sodCheck.compliant, true);
  });

  it('strictly blocks LOT_APPROVED when qaApprover equals deviationOwner even if all other gates score 90/90', () => {
    const lot = cloneLot(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771'));
    lot.qaApprover = { ...lot.deviationOwner, role: 'QA_APPROVER' };
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.sodCheck.compliant, false);
    assert.equal(result.gates[4].score, 0);
    assert.equal(result.verdict, 'HOLD_QUARANTINE');
    assert.ok(result.blockers.some((b) => b.includes('Self-approval violation')));
  });

  it('flags SoD violation when qaApprover is null', () => {
    const lot = cloneLot(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771'));
    lot.qaApprover = null;
    const sod = evaluateSeparationOfDuties(lot);
    assert.equal(sod.compliant, false);
    assert.equal(sod.qaApproverId, null);
  });

  it('cites Teamwork Graph user and team nodes in SoD check', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const sod = evaluateSeparationOfDuties(lot);
    assert.equal(sod.compliant, true);
    assert.ok(sod.teamworkGraphNodes.includes(`graph:user:${lot.deviationOwner.accountId}`));
    assert.ok(sod.teamworkGraphNodes.includes(`graph:team:${lot.qaApprover!.teamId}`));
  });

  it('penalizes Gate 2 when Confluence SOPs are empty or unlinked from eBR', () => {
    const lot = cloneLot(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771'));
    lot.sops = [];
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.gates[1].score, 0);
    assert.equal(result.gates[1].status, 'FAIL');
  });

  it('penalizes Gate 4 when cleanroom particulate, microbial, and calibration all fail', () => {
    const lot = cloneLot(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771'));
    lot.cleanroom.particulatePass = false;
    lot.cleanroom.microbialPass = false;
    lot.cleanroom.calibrationValid = false;
    lot.cleanroom.excursionNotes = 'HEPA filter differential pressure drop';
    const result = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    assert.equal(result.gates[3].score, 0);
    assert.equal(result.gates[3].status, 'FAIL');
  });

  it('penalizes Gate 6 and blocks LOT_APPROVED when 21 CFR ledger chain is tampered', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const validChain = buildLedgerChain(lot.initialLedgerSeed);
    const tampered = simulateLedgerTamper(validChain, 0, 'Altered post-release note');
    const result = evaluateLotCompliance(lot, tampered);
    assert.equal(result.gates[5].score, 0);
    assert.equal(result.gates[5].status, 'FAIL');
    assert.equal(result.verdict, 'HOLD_QUARANTINE');
  });

  it('resolves lot lookup cleanly by Jira issue key case-insensitively', () => {
    const byIssue = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'capa-218');
    assert.equal(byIssue.lotId, 'LOT-PHM-218');
  });
});
