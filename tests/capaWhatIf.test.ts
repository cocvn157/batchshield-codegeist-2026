import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BATCHSHIELD_FIXTURES, buildInitialLedgers, findLotByKeyOrId } from '../src/data/fixtures';
import { simulateCapaRemediation } from '../src/engine/capaWhatIf';

describe('Immutable CAPA & Quarantine What-If Simulator', () => {
  const ledgers = buildInitialLedgers(BATCHSHIELD_FIXTURES);

  it('never mutates the source lot fixture during simulation', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const snapshot = JSON.stringify(lot);

    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: ['CAPA-409-B', 'CAPA-409-C'],
        quarantinedSupplierLotIds: ['SUP-RES-8812'],
        verifiedSopIds: ['SOP-PK-209'],
        reassignedQaApproverId: 'acc-pvasquez-02',
        clearCleanroomExcursion: true
      },
      ledgers[lot.lotId]
    );

    assert.equal(JSON.stringify(lot), snapshot);
    assert.ok(sim.scoreDelta > 0);
  });

  it('returns zero delta and matching baseline/simulated verdicts when no toggles are selected', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const sim = simulateCapaRemediation(
      lot,
      { resolvedCapaIds: [], quarantinedSupplierLotIds: [], verifiedSopIds: [] },
      ledgers[lot.lotId]
    );
    assert.equal(sim.scoreDelta, 0);
    assert.equal(sim.containmentDeltaPct, 0);
    assert.equal(sim.exposedUnitsCleared, 0);
    assert.equal(sim.sodResolved, false);
    assert.equal(sim.verdictTransition, 'HOLD_QUARANTINE');
  });

  it('resolves Teamwork Graph SoD conflict when reassigning QA approver', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: [],
        quarantinedSupplierLotIds: [],
        verifiedSopIds: [],
        reassignedQaApproverId: 'acc-pvasquez-02'
      },
      ledgers[lot.lotId]
    );
    assert.equal(sim.sodResolved, true);
    assert.equal(sim.simulated.sodCheck.compliant, true);
    assert.equal(sim.simulated.gates[4].score, 10);
  });

  it('clears exposed downstream shipments when quarantining suspect supplier lot', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: [],
        quarantinedSupplierLotIds: ['SUP-RES-8812'],
        verifiedSopIds: []
      },
      ledgers[lot.lotId]
    );
    assert.equal(sim.exposedUnitsCleared, 350);
    assert.equal(sim.simulatedLineage.uncontainedShippedUnits, 0);
    assert.equal(sim.simulatedLineage.containmentPct, 100);
    assert.ok(sim.containmentDeltaPct > 0);
  });

  it('transitions LOT-MED-409 from HOLD_QUARANTINE to LOT_APPROVED under full remediation', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: ['CAPA-409-B', 'CAPA-409-C'],
        quarantinedSupplierLotIds: ['SUP-RES-8812'],
        verifiedSopIds: ['SOP-PK-209'],
        reassignedQaApproverId: 'acc-pvasquez-02'
      },
      ledgers[lot.lotId]
    );
    assert.equal(sim.baseline.verdict, 'HOLD_QUARANTINE');
    assert.equal(sim.simulated.verdict, 'LOT_APPROVED');
    assert.equal(sim.verdictTransition, 'HOLD_QUARANTINE -> LOT_APPROVED');
    assert.ok(sim.simulated.score >= 85);
  });

  it('transitions LOT-PHM-218 from RECALL_ESCALATE to LOT_APPROVED under full remediation', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-PHM-218');
    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: ['CAPA-218-A', 'CAPA-218-B'],
        quarantinedSupplierLotIds: ['SUP-VIAL-304'],
        verifiedSopIds: ['SOP-COLD-19'],
        clearCleanroomExcursion: true
      },
      ledgers[lot.lotId]
    );
    assert.equal(sim.baseline.verdict, 'RECALL_ESCALATE');
    assert.equal(sim.simulated.verdict, 'LOT_APPROVED');
    assert.equal(sim.exposedUnitsCleared, 2600);
  });

  it('closes CAPAs cleanly and recovers full 25/25 Gate 1 score', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-512');
    const sim = simulateCapaRemediation(
      lot,
      {
        resolvedCapaIds: ['CAPA-512-A'],
        quarantinedSupplierLotIds: ['SUP-PSF-610'],
        verifiedSopIds: [],
        clearCleanroomExcursion: true
      },
      ledgers[lot.lotId]
    );
    assert.equal(sim.simulated.gates[0].score, 25);
    assert.equal(sim.simulated.verdict, 'LOT_APPROVED');
  });
});
