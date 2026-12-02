import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BATCHSHIELD_FIXTURES, findLotByKeyOrId } from '../src/data/fixtures';
import { analyzeLotLineage } from '../src/engine/lotLineage';

describe('4-Tier Lot Recall Lineage Graph', () => {
  it('traverses all 4 tiers from Supplier Lot to Hospital Shipments for LOT-MED-409', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.maxTierTraversed, 4);
    assert.equal(analysis.nodesByTier.SUPPLIER_LOT.length, 2);
    assert.equal(analysis.nodesByTier.SUB_ASSEMBLY.length, 2);
    assert.equal(analysis.nodesByTier.FINISHED_LOT.length, 1);
    assert.equal(analysis.nodesByTier.SHIPMENT.length, 2);
  });

  it('computes quarantined vs uncontained shipped units and containment percentage accurately', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const analysis = analyzeLotLineage(lot, 4);
    // Finished lot (1850 Q) + MGH (200 Q) = 2050 quarantined; JHU (350 exposed) => total 2400
    assert.equal(analysis.quarantinedUnits, 2050);
    assert.equal(analysis.uncontainedShippedUnits, 350);
    assert.equal(analysis.totalExposedUnits, 2400);
    assert.equal(analysis.containmentPct, Math.round((2050 / 2400) * 100));
    assert.equal(analysis.recallSlaTier, 'CLASS_I_24H');
  });

  it('computes LOT-PHM-218 exposure across Mayo and Cleveland Clinic shipments', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-PHM-218');
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.uncontainedShippedUnits, 2600);
    assert.equal(analysis.quarantinedUnits, 2200);
    assert.equal(analysis.criticalShipmentsAffected, 2);
    assert.equal(analysis.recallSlaTier, 'CLASS_I_24H');
  });

  it('reports 100% containment and NONE SLA for released LOT-AUTO-771', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-AUTO-771');
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.uncontainedShippedUnits, 0);
    assert.equal(analysis.totalExposedUnits, 0);
    assert.equal(analysis.containmentPct, 100);
    assert.equal(analysis.recallSlaTier, 'NONE');
  });

  it('reports CONTAINED_INTERNAL SLA for LOT-MED-512 held prior to dispatch', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-512');
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.uncontainedShippedUnits, 0);
    assert.equal(analysis.quarantinedUnits, 1800);
    assert.equal(analysis.containmentPct, 100);
    assert.equal(analysis.recallSlaTier, 'CONTAINED_INTERNAL');
  });

  it('terminates safely on cyclic lineage graphs and logs cycleDetectedEdges', () => {
    const lot = structuredClone(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409'));
    lot.lineageEdges.push({
      from: 'SHP-JHU-09',
      to: 'SUP-RES-8812',
      relation: 'returned_cycle'
    });
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.cycleSafe, true);
    assert.equal(analysis.cycleDetectedEdges.length, 1);
    assert.equal(analysis.cycleDetectedEdges[0].from, 'SHP-JHU-09');
  });

  it('respects maxTier=2 truncation without visiting Tier 3 or Tier 4 nodes', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const analysis = analyzeLotLineage(lot, 2);
    assert.equal(analysis.maxTierTraversed, 2);
    assert.equal(analysis.nodesByTier.FINISHED_LOT.length, 0);
    assert.equal(analysis.nodesByTier.SHIPMENT.length, 0);
  });

  it('clamps out-of-range maxTier values safely between 1 and 4', () => {
    const lot = findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409');
    const low = analyzeLotLineage(lot, -3);
    const high = analyzeLotLineage(lot, 99);
    assert.equal(low.maxTierTraversed, 1);
    assert.equal(high.maxTierTraversed, 4);
  });

  it('assigns CLASS_II_72H when shipped units are exposed without criticalRecallRisk or activeRecallFlag', () => {
    const lot = structuredClone(findLotByKeyOrId(BATCHSHIELD_FIXTURES, 'LOT-MED-409'));
    lot.activeRecallFlag = false;
    for (const n of lot.lineageNodes) {
      n.criticalRecallRisk = false;
    }
    const analysis = analyzeLotLineage(lot, 4);
    assert.equal(analysis.uncontainedShippedUnits, 350);
    assert.equal(analysis.recallSlaTier, 'CLASS_II_72H');
  });
});
