import type { ContainmentStatus, LineageAnalysis, LineageNode, LineageTier } from '../../src/types';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusColors(status: ContainmentStatus): { stroke: string; fill: string; dot: string } {
  if (status === 'EXPOSED_SHIPPED') {
    return { stroke: '#DC2626', fill: '#FEF2F2', dot: '#DC2626' };
  }
  if (status === 'QUARANTINED' || status === 'CONTAINED') {
    return { stroke: '#D97706', fill: '#FFFBEB', dot: '#D97706' };
  }
  return { stroke: '#0D9488', fill: '#F0FDFA', dot: '#0D9488' };
}

interface NodePos {
  x: number;
  y: number;
  w: number;
  h: number;
  node: LineageNode;
}

const TIER_COLUMNS: Array<{ tier: LineageTier; label: string; x: number }> = [
  { tier: 'SUPPLIER_LOT', label: 'Tier 1 · Supplier lot', x: 18 },
  { tier: 'SUB_ASSEMBLY', label: 'Tier 2 · Sub-assembly', x: 248 },
  { tier: 'FINISHED_LOT', label: 'Tier 3 · Finished lot', x: 478 },
  { tier: 'SHIPMENT', label: 'Tier 4 · Shipments', x: 708 }
];

export function renderLineageSvg(
  lineage: LineageAnalysis,
  selectedNodeId: string | null
): string {
  const width = 920;
  const height = 400;
  const nodeW = 194;
  const nodeH = 76;

  const positions = new Map<string, NodePos>();

  for (const col of TIER_COLUMNS) {
    const nodes = lineage.nodesByTier[col.tier] ?? [];
    const totalHeight = nodes.length * nodeH + Math.max(0, nodes.length - 1) * 18;
    const startY = Math.max(54, Math.round((height - 32 - totalHeight) / 2) + 26);

    nodes.forEach((node, idx) => {
      positions.set(node.id, {
        x: col.x,
        y: startY + idx * (nodeH + 18),
        w: nodeW,
        h: nodeH,
        node
      });
    });
  }

  const headerMarkup = TIER_COLUMNS.map(
    (col) => `
    <text x="${col.x + 4}" y="26" font-size="12" font-weight="600" fill="#334155" font-family="Segoe UI, sans-serif">${escapeXml(col.label)}</text>
    <line x1="${col.x}" y1="36" x2="${col.x + nodeW}" y2="36" stroke="#CBD5E1" stroke-width="1" />
  `
  ).join('');

  const edgesMarkup = lineage.edges
    .map((edge) => {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) return '';

      const x1 = from.x + from.w;
      const y1 = from.y + from.h / 2;
      const x2 = to.x;
      const y2 = to.y + to.h / 2;
      const cx1 = x1 + Math.round((x2 - x1) * 0.45);
      const cx2 = x2 - Math.round((x2 - x1) * 0.45);

      const edgeColor =
        to.node.status === 'EXPOSED_SHIPPED'
          ? '#DC2626'
          : to.node.status === 'QUARANTINED' || to.node.status === 'CONTAINED'
            ? '#D97706'
            : '#0D9488';

      return `<path d="M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}" fill="none" stroke="${edgeColor}" stroke-width="1.75" stroke-opacity="0.75" />`;
    })
    .join('');

  const nodesMarkup = Array.from(positions.values())
    .map((pos) => {
      const colors = statusColors(pos.node.status);
      const isSelected = pos.node.id === selectedNodeId;
      const borderWidth = isSelected ? 2.2 : 1.25;
      const borderStroke = isSelected ? '#0B4F6C' : colors.stroke;
      const titleShort =
        pos.node.label.length > 26 ? `${pos.node.label.slice(0, 25)}...` : pos.node.label;
      const partnerShort =
        pos.node.facilityOrPartner.length > 24
          ? `${pos.node.facilityOrPartner.slice(0, 23)}...`
          : pos.node.facilityOrPartner;

      return `
      <g class="lineage-node-rect" data-node-id="${escapeXml(pos.node.id)}" role="button" tabindex="0">
        <rect x="${pos.x}" y="${pos.y}" width="${pos.w}" height="${pos.h}" rx="8" ry="8" fill="${colors.fill}" stroke="${borderStroke}" stroke-width="${borderWidth}" />
        <circle cx="${pos.x + 14}" cy="${pos.y + 18}" r="4.5" fill="${colors.dot}" />
        <text x="${pos.x + 24}" y="${pos.y + 22}" font-size="11.5" font-weight="600" fill="#0F172A" font-family="Consolas, monospace">${escapeXml(pos.node.id)}</text>
        <text x="${pos.x + 12}" y="${pos.y + 40}" font-size="11.5" font-weight="500" fill="#0F172A" font-family="Segoe UI, sans-serif">${escapeXml(titleShort)}</text>
        <text x="${pos.x + 12}" y="${pos.y + 58}" font-size="11" fill="#475569" font-family="Segoe UI, sans-serif">${escapeXml(partnerShort)} · ${pos.node.unitCount.toLocaleString()} u</text>
      </g>
    `;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="4-tier manufacturing recall lineage graph">
    <rect x="0" y="0" width="${width}" height="${height}" fill="#FAFBFD" />
    ${headerMarkup}
    ${edgesMarkup}
    ${nodesMarkup}
  </svg>`;
}
