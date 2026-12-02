import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { BATCHSHIELD_FIXTURES, buildInitialLedgers, findLotByKeyOrId } from '../src/data/fixtures';
import {
  appendLedgerEntry,
  buildLedgerChain,
  exportQualityPacketAdf,
  exportQualityPacketMarkdown,
  sha256Hex,
  simulateLedgerTamper,
  verifyLedgerChain
} from '../src/engine/auditLedger';
import { evaluateLotCompliance } from '../src/engine/complianceGates';
import { analyzeLotLineage } from '../src/engine/lotLineage';

describe('FIPS 180-4 SHA-256 & 21 CFR Part 11 Audit Ledger', () => {
  it('matches Node crypto SHA-256 bit-for-bit on empty, ASCII, and multi-byte UTF-8 inputs', () => {
    const samples = [
      '',
      'abc',
      'BatchShield QA 21 CFR Part 11 attestation',
      'Lưu Quốc Trung — Kiểm định chất lượng lô LOT-MED-409 ✓',
      'a'.repeat(1024)
    ];
    for (const s of samples) {
      const expected = crypto.createHash('sha256').update(s, 'utf8').digest('hex');
      assert.equal(sha256Hex(s), expected);
    }
  });

  it('verifies empty ledger chains cleanly', () => {
    const res = verifyLedgerChain([]);
    assert.equal(res.valid, true);
    assert.equal(res.checkedCount, 0);
  });

  it('chains multiple entries with prevHash linkage and verifies cleanly', () => {
    let chain = buildLedgerChain([
      {
        timestamp: '2026-12-01T10:00:00Z',
        lotId: 'LOT-MED-409',
        issueKey: 'CAPA-409',
        verdict: 'HOLD_QUARANTINE',
        signerId: 'acc-pvasquez-02',
        signerName: 'Priya Vasquez, CQA',
        signerRole: 'Independent QA',
        meaning: 'Hold',
        rationale: 'Initial quarantine hold.'
      }
    ]);
    chain = appendLedgerEntry(chain, {
      timestamp: '2026-12-02T09:00:00Z',
      lotId: 'LOT-MED-409',
      issueKey: 'CAPA-409',
      verdict: 'LOT_APPROVED',
      signerId: 'acc-pvasquez-02',
      signerName: 'Priya Vasquez, CQA',
      signerRole: 'Independent QA',
      meaning: 'Release',
      rationale: 'CAPAs closed and verified.'
    });

    assert.equal(chain.length, 2);
    assert.equal(chain[1].prevHash, chain[0].entryHash);
    const verification = verifyLedgerChain(chain);
    assert.equal(verification.valid, true);
    assert.equal(verification.checkedCount, 2);
    assert.equal(verification.headHash, chain[1].entryHash);
  });

  it('detects single-character rationale tampering via SHA-256 verification', () => {
    const chain = buildLedgerChain(BATCHSHIELD_FIXTURES[0].initialLedgerSeed);
    const tampered = simulateLedgerTamper(chain, 0, 'Tampered rationale');
    const verification = verifyLedgerChain(tampered);
    assert.equal(verification.valid, false);
    assert.equal(verification.brokenIndex, 0);
    assert.ok(verification.failureReason?.includes('payload tampered'));
    assert.notEqual(verification.expectedHash, verification.actualHash);
  });

  it('simulateLedgerTamper does not mutate the original chain', () => {
    const chain = buildLedgerChain(BATCHSHIELD_FIXTURES[0].initialLedgerSeed);
    const before = chain[0].rationale;
    const tampered = simulateLedgerTamper(chain, 0, 'Altered');
    assert.equal(chain[0].rationale, before);
    assert.equal(tampered[0].rationale, 'Altered');
    assert.equal(verifyLedgerChain(chain).valid, true);
  });

  it('detects prevHash chain breaks between entry 1 and entry 2', () => {
    let chain = buildLedgerChain(BATCHSHIELD_FIXTURES[0].initialLedgerSeed);
    chain = appendLedgerEntry(chain, {
      timestamp: '2026-12-02T09:15:00Z',
      lotId: 'LOT-MED-409',
      issueKey: 'CAPA-409',
      verdict: 'HOLD_QUARANTINE',
      signerId: 'acc-pvasquez-02',
      signerName: 'Priya Vasquez, CQA',
      signerRole: 'Independent QA',
      meaning: 'Review',
      rationale: 'Second review.'
    });
    chain[1] = { ...chain[1], prevHash: 'f'.repeat(64) };
    const verification = verifyLedgerChain(chain);
    assert.equal(verification.valid, false);
    assert.equal(verification.brokenIndex, 1);
  });

  it('detects sequence number discontinuity', () => {
    const chain = buildLedgerChain(BATCHSHIELD_FIXTURES[0].initialLedgerSeed);
    chain[0] = { ...chain[0], sequence: 9 };
    const verification = verifyLedgerChain(chain);
    assert.equal(verification.valid, false);
    assert.equal(verification.brokenIndex, 0);
  });

  it('exports well-formed Markdown Quality Dossier with 6-gate table and chain status', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const evaluation = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    const lineage = analyzeLotLineage(lot, 4);

    const md = exportQualityPacketMarkdown(evaluation, lineage, ledgers[lot.lotId]);
    assert.ok(md.includes('LOT-MED-409'));
    assert.ok(md.includes('CAPA-409'));
    assert.ok(md.includes('6-Gate Compliance Breakdown'));
    assert.ok(md.includes('VERIFIED'));
  });

  it('exports valid Atlassian Document Format (ADF v1) JSON packet', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const evaluation = evaluateLotCompliance(lot, ledgers[lot.lotId]);
    const lineage = analyzeLotLineage(lot, 4);

    const adf = exportQualityPacketAdf(evaluation, lineage, ledgers[lot.lotId]);
    assert.equal(adf.type, 'doc');
    assert.equal(adf.version, 1);
    assert.ok(Array.isArray(adf.content));
    assert.ok(adf.content.length >= 4);
    assert.equal(adf.content[2].type, 'bulletList');
    assert.equal(adf.content[2].content?.length, 6);
  });

  it('marks Markdown export as FAILED when ledger is tampered', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);
    const tampered = simulateLedgerTamper(ledgers[lot.lotId], 0, 'Altered');
    const evaluation = evaluateLotCompliance(lot, tampered);
    const lineage = analyzeLotLineage(lot, 4);

    const md = exportQualityPacketMarkdown(evaluation, lineage, tampered);
    assert.ok(md.includes('FAILED at #1'));
  });

  it('preserves genesis hash of 64 zeros on first entry', () => {
    const chain = buildLedgerChain(BATCHSHIELD_FIXTURES[0].initialLedgerSeed);
    assert.equal(chain[0].prevHash, '0'.repeat(64));
    assert.equal(chain[0].entryHash.length, 64);
  });
});
