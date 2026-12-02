export type RegulatoryStandard = 'FDA_21CFR_820' | 'FDA_21CFR_211' | 'ISO_13485' | 'IATF_16949' | 'EU_ANNEX_11';

export type LotVerdict = 'LOT_APPROVED' | 'HOLD_QUARANTINE' | 'RECALL_ESCALATE';

export type GateStatus = 'PASS' | 'WARN' | 'FAIL';

export type GateId =
  | 'open_capas'
  | 'sop_traceability'
  | 'supplier_quarantine'
  | 'cleanroom_calibration'
  | 'dual_signatory_sod'
  | 'cfr_audit_sla';

export type CapaSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR';

export type CapaState = 'OPEN' | 'IN_CONTAINMENT' | 'CLOSED';

export interface CapaRecord {
  id: string;
  title: string;
  severity: CapaSeverity;
  state: CapaState;
  slaHoursRemaining: number;
  rootCauseSummary: string;
}

export interface SopReference {
  id: string;
  title: string;
  revision: string;
  expectedRevision: string;
  approved: boolean;
  confluencePageId: string;
  ebrLinked: boolean;
}

export interface SupplierLotInput {
  id: string;
  materialName: string;
  supplierName: string;
  coaVerified: boolean;
  quarantineState: 'RELEASED' | 'QUARANTINED' | 'DEFECT_SUSPECT';
  affectedUnits: number;
}

export interface CleanroomEvidence {
  isoClass: string;
  particulatePass: boolean;
  microbialPass: boolean;
  calibrationValid: boolean;
  calibrationHoursToExpiry: number;
  excursionNotes: string | null;
}

export interface TeamworkParticipant {
  accountId: string;
  displayName: string;
  role: 'DEVIATION_OWNER' | 'QA_APPROVER' | 'SITE_DIRECTOR';
  teamName: string;
  teamId: string;
}

export type LineageTier = 'SUPPLIER_LOT' | 'SUB_ASSEMBLY' | 'FINISHED_LOT' | 'SHIPMENT';

export type ContainmentStatus = 'CONTAINED' | 'QUARANTINED' | 'EXPOSED_SHIPPED' | 'CLEARED';

export interface LineageNode {
  id: string;
  tier: LineageTier;
  tierNumber: 1 | 2 | 3 | 4;
  label: string;
  facilityOrPartner: string;
  unitCount: number;
  status: ContainmentStatus;
  criticalRecallRisk: boolean;
}

export interface LineageEdge {
  from: string;
  to: string;
  relation: string;
}

export interface LotRecord {
  lotId: string;
  issueKey: string;
  projectKey: string;
  plantId: string;
  plantName: string;
  productName: string;
  industryDomain: 'MEDTECH' | 'PHARMA_BIOLOGICS' | 'EV_AUTOMOTIVE';
  standards: RegulatoryStandard[];
  batchSizeUnits: number;
  updatedAt: string;
  activeRecallFlag: boolean;
  deviationOwner: TeamworkParticipant;
  qaApprover: TeamworkParticipant | null;
  candidateApprovers: TeamworkParticipant[];
  capas: CapaRecord[];
  sops: SopReference[];
  supplierLots: SupplierLotInput[];
  cleanroom: CleanroomEvidence;
  lineageNodes: LineageNode[];
  lineageEdges: LineageEdge[];
  initialLedgerSeed: Omit<AuditLedgerEntry, 'sequence' | 'prevHash' | 'entryHash'>[];
}

export interface GateScoreResult {
  id: GateId;
  name: string;
  weight: number;
  score: number;
  status: GateStatus;
  findings: string[];
  citations: string[];
}

export interface SeparationOfDutiesCheck {
  compliant: boolean;
  deviationOwnerId: string;
  deviationOwnerName: string;
  qaApproverId: string | null;
  qaApproverName: string | null;
  conflictReason: string | null;
  teamworkGraphNodes: string[];
}

export interface ComplianceEvaluation {
  lotId: string;
  issueKey: string;
  plantId: string;
  productName: string;
  score: number;
  verdict: LotVerdict;
  gates: GateScoreResult[];
  sodCheck: SeparationOfDutiesCheck;
  criticalOpenCapas: number;
  blockers: string[];
  recommendedActions: string[];
  evaluatedAt: string;
}

export type RecallSlaTier = 'CLASS_I_24H' | 'CLASS_II_72H' | 'CONTAINED_INTERNAL' | 'NONE';

export interface LineageAnalysis {
  rootLotId: string;
  maxTierTraversed: number;
  cycleSafe: boolean;
  cycleDetectedEdges: LineageEdge[];
  nodes: LineageNode[];
  edges: LineageEdge[];
  nodesByTier: Record<LineageTier, LineageNode[]>;
  totalExposedUnits: number;
  quarantinedUnits: number;
  uncontainedShippedUnits: number;
  clearedUnits: number;
  containmentPct: number;
  criticalShipmentsAffected: number;
  recallSlaTier: RecallSlaTier;
}

export interface WhatIfSimulationInput {
  resolvedCapaIds: string[];
  quarantinedSupplierLotIds: string[];
  verifiedSopIds: string[];
  reassignedQaApproverId?: string;
  clearCleanroomExcursion?: boolean;
}

export interface WhatIfSimulationResult {
  lotId: string;
  baseline: ComplianceEvaluation;
  simulated: ComplianceEvaluation;
  baselineLineage: LineageAnalysis;
  simulatedLineage: LineageAnalysis;
  scoreDelta: number;
  containmentDeltaPct: number;
  exposedUnitsCleared: number;
  sodResolved: boolean;
  verdictTransition: string;
}

export interface AuditLedgerEntry {
  sequence: number;
  timestamp: string;
  lotId: string;
  issueKey: string;
  verdict: LotVerdict;
  signerId: string;
  signerName: string;
  signerRole: string;
  meaning: string;
  rationale: string;
  prevHash: string;
  entryHash: string;
}

export interface LedgerVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenIndex: number | null;
  failureReason: string | null;
  expectedHash: string | null;
  actualHash: string | null;
  headHash: string;
}

export interface AdfNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: AdfNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

export interface AdfDocument {
  type: 'doc';
  version: 1;
  content: AdfNode[];
}

export type McpToolName =
  | 'evaluate-lot-release'
  | 'trace-supplier-lot-impact'
  | 'audit-plant-deviations'
  | 'record-qa-esign-attestation';

export interface McpReasoningStep {
  step: number;
  phase: string;
  summary: string;
  citations: string[];
}

export interface McpToolExecutionResult {
  tool: McpToolName;
  ok: boolean;
  executedAt: string;
  reasoningTrace: McpReasoningStep[];
  payload: unknown;
  error?: string;
}

export interface PlantAuditSummaryItem {
  lotId: string;
  issueKey: string;
  plantId: string;
  productName: string;
  industryDomain: LotRecord['industryDomain'];
  score: number;
  verdict: LotVerdict;
  criticalOpenCapas: number;
  uncontainedShippedUnits: number;
  containmentPct: number;
  sodCompliant: boolean;
  recallSlaTier: RecallSlaTier;
}

export interface WorkspaceState {
  mode: 'forge-live' | 'standalone-demo';
  activeLotId: string;
  activeIssueKey: string | null;
  activeProjectKey: string | null;
  lots: LotRecord[];
  evaluations: Record<string, ComplianceEvaluation>;
  lineages: Record<string, LineageAnalysis>;
  ledgers: Record<string, AuditLedgerEntry[]>;
  ledgerVerifications: Record<string, LedgerVerificationResult>;
}
