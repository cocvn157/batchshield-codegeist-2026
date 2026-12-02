import type {
  LineageAnalysis,
  LineageEdge,
  LineageNode,
  LineageTier,
  LotRecord,
  RecallSlaTier
} from '../types';

const TIER_ORDER: Record<LineageTier, 1 | 2 | 3 | 4> = {
  SUPPLIER_LOT: 1,
  SUB_ASSEMBLY: 2,
  FINISHED_LOT: 3,
  SHIPMENT: 4
};

/**
 * Cycle-safe BFS across the 4-tier manufacturing lineage graph:
 * Supplier Lot (Tier 1) -> Sub-Assembly (Tier 2) -> Finished Lot (Tier 3) -> Hospital/Clinic Shipments (Tier 4).
 */
export function analyzeLotLineage(lot: LotRecord, maxTier = 4): LineageAnalysis {
  const clampedTier = Math.max(1, Math.min(4, Math.floor(maxTier)));
  const nodeMap = new Map<string, LineageNode>();
  for (const node of lot.lineageNodes) {
    nodeMap.set(node.id, node);
  }

  const adj = new Map<string, LineageEdge[]>();
  for (const edge of lot.lineageEdges) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from)!.push(edge);
  }

  // Start BFS from all Tier 1 supplier lot roots (or fallback to all nodes if no Tier 1 roots exist)
  const roots = lot.lineageNodes.filter((n) => n.tier === 'SUPPLIER_LOT');
  const queue: string[] = (roots.length > 0 ? roots : lot.lineageNodes.slice(0, 1)).map((n) => n.id);
  const visited = new Set<string>(queue);
  const traversedEdges: LineageEdge[] = [];
  const cycleDetectedEdges: LineageEdge[] = [];
  const traversedNodes: LineageNode[] = [];

  let head = 0;
  while (head < queue.length) {
    const currentId = queue[head++];
    const currentNode = nodeMap.get(currentId);
    if (!currentNode) continue;
    if (TIER_ORDER[currentNode.tier] > clampedTier) continue;

    traversedNodes.push(currentNode);

    const outgoing = adj.get(currentId) ?? [];
    for (const edge of outgoing) {
      const targetNode = nodeMap.get(edge.to);
      if (!targetNode) continue;
      if (TIER_ORDER[targetNode.tier] > clampedTier) continue;

      if (visited.has(edge.to)) {
        // Record cycle edge without looping endlessly
        if (TIER_ORDER[targetNode.tier] <= TIER_ORDER[currentNode.tier]) {
          cycleDetectedEdges.push(edge);
        } else {
          traversedEdges.push(edge);
        }
        continue;
      }

      visited.add(edge.to);
      traversedEdges.push(edge);
      queue.push(edge.to);
    }
  }

  const nodesByTier: Record<LineageTier, LineageNode[]> = {
    SUPPLIER_LOT: [],
    SUB_ASSEMBLY: [],
    FINISHED_LOT: [],
    SHIPMENT: []
  };

  let maxTierTraversed = 1;
  for (const node of traversedNodes) {
    nodesByTier[node.tier].push(node);
    if (node.tierNumber > maxTierTraversed) {
      maxTierTraversed = node.tierNumber;
    }
  }

  // Compute unit exposure strictly on finished/shipment downstream or suspect tiers to avoid double-counting.
  // Use Tier 4 shipments + Tier 3 finished lots held internally as the canonical unit exposure basis.
  const downstreamBasis =
    nodesByTier.SHIPMENT.length > 0 || nodesByTier.FINISHED_LOT.length > 0
      ? [...nodesByTier.FINISHED_LOT, ...nodesByTier.SHIPMENT]
      : traversedNodes;

  let quarantinedUnits = 0;
  let uncontainedShippedUnits = 0;
  let clearedUnits = 0;
  let criticalShipmentsAffected = 0;

  for (const node of downstreamBasis) {
    if (node.status === 'QUARANTINED' || node.status === 'CONTAINED') {
      quarantinedUnits += node.unitCount;
    } else if (node.status === 'EXPOSED_SHIPPED') {
      uncontainedShippedUnits += node.unitCount;
      if (node.tier === 'SHIPMENT' && node.criticalRecallRisk) {
        criticalShipmentsAffected++;
      }
    } else if (node.status === 'CLEARED') {
      clearedUnits += node.unitCount;
    }
  }

  const totalExposedUnits = quarantinedUnits + uncontainedShippedUnits;
  const containmentPct =
    totalExposedUnits === 0 ? 100 : Math.round((quarantinedUnits / totalExposedUnits) * 100);

  let recallSlaTier: RecallSlaTier = 'NONE';
  if (criticalShipmentsAffected > 0 || lot.activeRecallFlag) {
    recallSlaTier = 'CLASS_I_24H';
  } else if (uncontainedShippedUnits > 0) {
    recallSlaTier = 'CLASS_II_72H';
  } else if (quarantinedUnits > 0) {
    recallSlaTier = 'CONTAINED_INTERNAL';
  }

  return {
    rootLotId: lot.lotId,
    maxTierTraversed,
    cycleSafe: true,
    cycleDetectedEdges,
    nodes: traversedNodes,
    edges: traversedEdges,
    nodesByTier,
    totalExposedUnits,
    quarantinedUnits,
    uncontainedShippedUnits,
    clearedUnits,
    containmentPct,
    criticalShipmentsAffected,
    recallSlaTier
  };
}
