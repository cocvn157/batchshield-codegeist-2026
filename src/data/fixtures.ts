import type { AuditLedgerEntry, LotRecord } from '../types';
import { buildLedgerChain } from '../engine/auditLedger';

export const BATCHSHIELD_FIXTURES: LotRecord[] = [
  {
    lotId: 'LOT-MED-409',
    issueKey: 'CAPA-409',
    projectKey: 'CAPA',
    plantId: 'MED-PLANT-01',
    plantName: 'Minneapolis Sterile MedTech Facility',
    productName: 'NeuroFlow Steerable Balloon Catheter (7Fr)',
    industryDomain: 'MEDTECH',
    standards: ['FDA_21CFR_820', 'ISO_13485'],
    batchSizeUnits: 2400,
    updatedAt: '2026-12-02T08:45:00Z',
    activeRecallFlag: false,
    deviationOwner: {
      accountId: 'acc-mchen-01',
      displayName: 'Dr. Marcus Chen',
      role: 'DEVIATION_OWNER',
      teamName: 'Sterile Catheter Manufacturing',
      teamId: 'team-mfg-sterile'
    },
    qaApprover: {
      accountId: 'acc-mchen-01',
      displayName: 'Dr. Marcus Chen',
      role: 'QA_APPROVER',
      teamName: 'Sterile Catheter Manufacturing',
      teamId: 'team-mfg-sterile'
    },
    candidateApprovers: [
      {
        accountId: 'acc-pvasquez-02',
        displayName: 'Priya Vasquez, CQA',
        role: 'QA_APPROVER',
        teamName: 'Independent Regulatory QA',
        teamId: 'team-qa-regulatory'
      },
      {
        accountId: 'acc-hnakamura-03',
        displayName: 'Hiroshi Nakamura, RAC',
        role: 'SITE_DIRECTOR',
        teamName: 'Quality Systems Governance',
        teamId: 'team-qs-gov'
      }
    ],
    capas: [
      {
        id: 'CAPA-409-B',
        title: 'EO Sterilization Biological Indicator Margin Drift',
        severity: 'CRITICAL',
        state: 'OPEN',
        slaHoursRemaining: 18,
        rootCauseSummary: 'Chamber humidity sensor lag during pre-conditioning dwell'
      },
      {
        id: 'CAPA-409-C',
        title: 'Pouch Peel-Strength Statistical Sample Outlier',
        severity: 'MINOR',
        state: 'CLOSED',
        slaHoursRemaining: 36,
        rootCauseSummary: 'Heat-sealer jaw #2 thermocouple variance (+2.1 C)'
      }
    ],
    sops: [
      {
        id: 'SOP-STER-104',
        title: 'Ethylene Oxide Sterilization Cycle Validation',
        revision: 'Rev 4.2',
        expectedRevision: 'Rev 4.2',
        approved: true,
        confluencePageId: 'CONF-88210',
        ebrLinked: true
      },
      {
        id: 'SOP-PK-209',
        title: 'Tyvek Sterile Barrier Seal Integrity Inspection',
        revision: 'Rev 2.1',
        expectedRevision: 'Rev 2.1',
        approved: false,
        confluencePageId: 'CONF-88245',
        ebrLinked: true
      }
    ],
    supplierLots: [
      {
        id: 'SUP-RES-8812',
        materialName: 'Pebax 7233 Medical Elastomer Resin',
        supplierName: 'Arkema MedPolymer Corp',
        coaVerified: true,
        quarantineState: 'DEFECT_SUSPECT',
        affectedUnits: 1450
      },
      {
        id: 'SUP-TYV-1190',
        materialName: 'DuPont Tyvek 1073B Sterile Pouch',
        supplierName: 'Oliver Healthcare Packaging',
        coaVerified: true,
        quarantineState: 'RELEASED',
        affectedUnits: 950
      }
    ],
    cleanroom: {
      isoClass: 'ISO Class 7',
      particulatePass: true,
      microbialPass: true,
      calibrationValid: true,
      calibrationHoursToExpiry: 190,
      excursionNotes: null
    },
    lineageNodes: [
      {
        id: 'SUP-RES-8812',
        tier: 'SUPPLIER_LOT',
        tierNumber: 1,
        label: 'Pebax 7233 Resin (SUP-RES-8812)',
        facilityOrPartner: 'Arkema MedPolymer',
        unitCount: 1450,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SUP-TYV-1190',
        tier: 'SUPPLIER_LOT',
        tierNumber: 1,
        label: 'Tyvek 1073B Pouch (SUP-TYV-1190)',
        facilityOrPartner: 'Oliver Healthcare',
        unitCount: 950,
        status: 'CLEARED',
        criticalRecallRisk: false
      },
      {
        id: 'SUB-EXT-409A',
        tier: 'SUB_ASSEMBLY',
        tierNumber: 2,
        label: 'Braided Shaft Extrusion #409A',
        facilityOrPartner: 'Line B2 — Minneapolis',
        unitCount: 1450,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SUB-BAL-409B',
        tier: 'SUB_ASSEMBLY',
        tierNumber: 2,
        label: 'Distal Balloon Weld #409B',
        facilityOrPartner: 'Line B4 — Minneapolis',
        unitCount: 950,
        status: 'CLEARED',
        criticalRecallRisk: false
      },
      {
        id: 'LOT-MED-409',
        tier: 'FINISHED_LOT',
        tierNumber: 3,
        label: 'Finished Catheter Lot 409 (Vault Hold)',
        facilityOrPartner: 'Minneapolis Distribution Cage',
        unitCount: 1850,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SHP-JHU-09',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Johns Hopkins Cath Lab Eval Pack',
        facilityOrPartner: 'Baltimore, MD',
        unitCount: 350,
        status: 'EXPOSED_SHIPPED',
        criticalRecallRisk: true
      },
      {
        id: 'SHP-MGH-14',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Mass General Vascular Buffer',
        facilityOrPartner: 'Boston, MA',
        unitCount: 200,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      }
    ],
    lineageEdges: [
      { from: 'SUP-RES-8812', to: 'SUB-EXT-409A', relation: 'extruded_into' },
      { from: 'SUP-TYV-1190', to: 'SUB-BAL-409B', relation: 'packaged_with' },
      { from: 'SUB-EXT-409A', to: 'LOT-MED-409', relation: 'assembled_into' },
      { from: 'SUB-BAL-409B', to: 'LOT-MED-409', relation: 'assembled_into' },
      { from: 'LOT-MED-409', to: 'SHP-JHU-09', relation: 'shipped_to' },
      { from: 'LOT-MED-409', to: 'SHP-MGH-14', relation: 'staged_at' }
    ],
    initialLedgerSeed: [
      {
        timestamp: '2026-12-01T14:20:00Z',
        lotId: 'LOT-MED-409',
        issueKey: 'CAPA-409',
        verdict: 'HOLD_QUARANTINE',
        signerId: 'acc-pvasquez-02',
        signerName: 'Priya Vasquez, CQA',
        signerRole: 'Independent Regulatory QA',
        meaning: 'Initial Quarantine Hold Entry',
        rationale: 'Placed lot on automatic quarantine pending CAPA-409-B EO cycle review.'
      }
    ]
  },
  {
    lotId: 'LOT-PHM-218',
    issueKey: 'CAPA-218',
    projectKey: 'CAPA',
    plantId: 'PHM-COLD-02',
    plantName: 'Raleigh Biologics Fill-Finish Site',
    productName: 'Vaxira-mAb Subcutaneous Vial 150mg/mL',
    industryDomain: 'PHARMA_BIOLOGICS',
    standards: ['FDA_21CFR_211', 'EU_ANNEX_11'],
    batchSizeUnits: 4800,
    updatedAt: '2026-12-02T09:05:00Z',
    activeRecallFlag: true,
    deviationOwner: {
      accountId: 'acc-srodriguez-04',
      displayName: 'Sofia Rodriguez, MS',
      role: 'DEVIATION_OWNER',
      teamName: 'Cold-Chain Logistics QA',
      teamId: 'team-phm-cold'
    },
    qaApprover: {
      accountId: 'acc-dkim-05',
      displayName: 'Dr. Daniel Kim, QP',
      role: 'QA_APPROVER',
      teamName: 'Qualified Person Release Board',
      teamId: 'team-phm-qp'
    },
    candidateApprovers: [
      {
        accountId: 'acc-dkim-05',
        displayName: 'Dr. Daniel Kim, QP',
        role: 'QA_APPROVER',
        teamName: 'Qualified Person Release Board',
        teamId: 'team-phm-qp'
      },
      {
        accountId: 'acc-pvasquez-02',
        displayName: 'Priya Vasquez, CQA',
        role: 'QA_APPROVER',
        teamName: 'Independent Regulatory QA',
        teamId: 'team-qa-regulatory'
      }
    ],
    capas: [
      {
        id: 'CAPA-218-A',
        title: '3.8h Cold-Chain Excursion Above 8.0 C on Lane I-95',
        severity: 'CRITICAL',
        state: 'OPEN',
        slaHoursRemaining: 4,
        rootCauseSummary: 'Passive shipper PCM gel pack pre-conditioning error at 3PL hub'
      },
      {
        id: 'CAPA-218-B',
        title: 'Elastomer Vial Stopper Silicone Micro-Droplet Shift',
        severity: 'MAJOR',
        state: 'OPEN',
        slaHoursRemaining: 16,
        rootCauseSummary: 'Supplier curing oven zone-3 drift on batch SUP-VIAL-304'
      }
    ],
    sops: [
      {
        id: 'SOP-COLD-19',
        title: '2-8 C Biologics Lane Excursion Stability Assessment',
        revision: 'Rev 3.1',
        expectedRevision: 'Rev 3.4',
        approved: false,
        confluencePageId: 'CONF-91004',
        ebrLinked: false
      },
      {
        id: 'SOP-ASEP-07',
        title: 'ISO 5 Aseptic Filling Environmental Monitoring',
        revision: 'Rev 6.0',
        expectedRevision: 'Rev 6.0',
        approved: true,
        confluencePageId: 'CONF-91012',
        ebrLinked: true
      }
    ],
    supplierLots: [
      {
        id: 'SUP-VIAL-304',
        materialName: '2R Type-I Borosilicate Vials & FluroTec Stoppers',
        supplierName: 'West Pharma Components',
        coaVerified: false,
        quarantineState: 'DEFECT_SUSPECT',
        affectedUnits: 4800
      }
    ],
    cleanroom: {
      isoClass: 'ISO Class 5',
      particulatePass: true,
      microbialPass: false,
      calibrationValid: true,
      calibrationHoursToExpiry: 48,
      excursionNotes: '3.8h thermal excursion peak 11.4 C recorded by TempTale logger TT-9941'
    },
    lineageNodes: [
      {
        id: 'SUP-VIAL-304',
        tier: 'SUPPLIER_LOT',
        tierNumber: 1,
        label: 'FluroTec Stoppers (SUP-VIAL-304)',
        facilityOrPartner: 'West Pharma',
        unitCount: 4800,
        status: 'QUARANTINED',
        criticalRecallRisk: true
      },
      {
        id: 'SUB-FILL-218',
        tier: 'SUB_ASSEMBLY',
        tierNumber: 2,
        label: 'Aseptic Fill Line 1 Bulk Vials',
        facilityOrPartner: 'Raleigh Suite A',
        unitCount: 4800,
        status: 'QUARANTINED',
        criticalRecallRisk: true
      },
      {
        id: 'LOT-PHM-218',
        tier: 'FINISHED_LOT',
        tierNumber: 3,
        label: 'Vaxira-mAb Finished Lot 218 (Depot Hold)',
        facilityOrPartner: 'Raleigh Cold Vault',
        unitCount: 2200,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SHP-MAYO-04',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Mayo Clinic Infusion Pharmacy',
        facilityOrPartner: 'Rochester, MN',
        unitCount: 1400,
        status: 'EXPOSED_SHIPPED',
        criticalRecallRisk: true
      },
      {
        id: 'SHP-CLEV-11',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Cleveland Clinic Specialty Oncology',
        facilityOrPartner: 'Cleveland, OH',
        unitCount: 1200,
        status: 'EXPOSED_SHIPPED',
        criticalRecallRisk: true
      }
    ],
    lineageEdges: [
      { from: 'SUP-VIAL-304', to: 'SUB-FILL-218', relation: 'stoppered_on' },
      { from: 'SUB-FILL-218', to: 'LOT-PHM-218', relation: 'packaged_into' },
      { from: 'LOT-PHM-218', to: 'SHP-MAYO-04', relation: 'cold_shipped' },
      { from: 'LOT-PHM-218', to: 'SHP-CLEV-11', relation: 'cold_shipped' }
    ],
    initialLedgerSeed: [
      {
        timestamp: '2026-12-01T19:10:00Z',
        lotId: 'LOT-PHM-218',
        issueKey: 'CAPA-218',
        verdict: 'RECALL_ESCALATE',
        signerId: 'acc-dkim-05',
        signerName: 'Dr. Daniel Kim, QP',
        signerRole: 'Qualified Person',
        meaning: 'Class I Recall Escalation Notice',
        rationale: 'Thermal excursion > 8C exceeds stability budget; initiating clinic quarantine notice.'
      }
    ]
  },
  {
    lotId: 'LOT-AUTO-771',
    issueKey: 'CAPA-771',
    projectKey: 'CAPA',
    plantId: 'AUTO-PWR-03',
    plantName: 'Austin EV Powertrain Module Plant',
    productName: '800V SiC Traction Inverter IGBT Module',
    industryDomain: 'EV_AUTOMOTIVE',
    standards: ['IATF_16949'],
    batchSizeUnits: 3200,
    updatedAt: '2026-12-02T07:55:00Z',
    activeRecallFlag: false,
    deviationOwner: {
      accountId: 'acc-ksato-06',
      displayName: 'Kenji Sato, PE',
      role: 'DEVIATION_OWNER',
      teamName: 'Power Electronics Assembly',
      teamId: 'team-auto-pwr'
    },
    qaApprover: {
      accountId: 'acc-erostova-07',
      displayName: 'Elena Rostova, IATF Lead',
      role: 'QA_APPROVER',
      teamName: 'Automotive Reliability QA',
      teamId: 'team-auto-qa'
    },
    candidateApprovers: [
      {
        accountId: 'acc-erostova-07',
        displayName: 'Elena Rostova, IATF Lead',
        role: 'QA_APPROVER',
        teamName: 'Automotive Reliability QA',
        teamId: 'team-auto-qa'
      }
    ],
    capas: [
      {
        id: 'CAPA-771-A',
        title: 'Ultrasonic Ribbon-Bond Pull-Force Transient Check',
        severity: 'MINOR',
        state: 'CLOSED',
        slaHoursRemaining: 48,
        rootCauseSummary: 'Replaced ultrasonic transducer horn; 100% AOI shear re-test passed'
      }
    ],
    sops: [
      {
        id: 'SOP-IGBT-42',
        title: 'SiC Die-Attach Void X-Ray & Pull-Test Release Criteria',
        revision: 'Rev 5.1',
        expectedRevision: 'Rev 5.1',
        approved: true,
        confluencePageId: 'CONF-77401',
        ebrLinked: true
      }
    ],
    supplierLots: [
      {
        id: 'SUP-DBC-119',
        materialName: 'AlN Direct-Bonded Copper Ceramic Substrate',
        supplierName: 'Rogers Curamik GmbH',
        coaVerified: true,
        quarantineState: 'RELEASED',
        affectedUnits: 3200
      }
    ],
    cleanroom: {
      isoClass: 'ISO Class 6',
      particulatePass: true,
      microbialPass: true,
      calibrationValid: true,
      calibrationHoursToExpiry: 640,
      excursionNotes: null
    },
    lineageNodes: [
      {
        id: 'SUP-DBC-119',
        tier: 'SUPPLIER_LOT',
        tierNumber: 1,
        label: 'AlN DBC Substrate (SUP-DBC-119)',
        facilityOrPartner: 'Rogers Curamik',
        unitCount: 3200,
        status: 'CLEARED',
        criticalRecallRisk: false
      },
      {
        id: 'SUB-DIE-771',
        tier: 'SUB_ASSEMBLY',
        tierNumber: 2,
        label: 'Sintered SiC Half-Bridge Stack',
        facilityOrPartner: 'Austin Cleanbay 3',
        unitCount: 3200,
        status: 'CLEARED',
        criticalRecallRisk: false
      },
      {
        id: 'LOT-AUTO-771',
        tier: 'FINISHED_LOT',
        tierNumber: 3,
        label: '800V Inverter Lot 771 (Released)',
        facilityOrPartner: 'Austin Finished Staging',
        unitCount: 1200,
        status: 'CLEARED',
        criticalRecallRisk: false
      },
      {
        id: 'SHP-OEM-01',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Gigafactory Drivetrain Line 2',
        facilityOrPartner: 'Austin, TX',
        unitCount: 2000,
        status: 'CLEARED',
        criticalRecallRisk: false
      }
    ],
    lineageEdges: [
      { from: 'SUP-DBC-119', to: 'SUB-DIE-771', relation: 'sintered_onto' },
      { from: 'SUB-DIE-771', to: 'LOT-AUTO-771', relation: 'encapsulated_into' },
      { from: 'LOT-AUTO-771', to: 'SHP-OEM-01', relation: 'delivered_to' }
    ],
    initialLedgerSeed: [
      {
        timestamp: '2026-12-01T16:40:00Z',
        lotId: 'LOT-AUTO-771',
        issueKey: 'CAPA-771',
        verdict: 'LOT_APPROVED',
        signerId: 'acc-erostova-07',
        signerName: 'Elena Rostova, IATF Lead',
        signerRole: 'Automotive Reliability QA',
        meaning: 'PPAP / IATF Lot Release Attestation',
        rationale: '100% X-ray void inspection < 1.2%; CAPA-771-A verified closed.'
      }
    ]
  },
  {
    lotId: 'LOT-MED-512',
    issueKey: 'CAPA-512',
    projectKey: 'CAPA',
    plantId: 'MED-PLANT-01',
    plantName: 'Minneapolis Sterile MedTech Facility',
    productName: 'RenalPure High-Flux Dialysis Cartridge',
    industryDomain: 'MEDTECH',
    standards: ['FDA_21CFR_820', 'ISO_13485'],
    batchSizeUnits: 1800,
    updatedAt: '2026-12-02T08:15:00Z',
    activeRecallFlag: false,
    deviationOwner: {
      accountId: 'acc-tnguyen-08',
      displayName: 'Thao Nguyen, BME',
      role: 'DEVIATION_OWNER',
      teamName: 'Membrane Fiber Spinning',
      teamId: 'team-mfg-membrane'
    },
    qaApprover: {
      accountId: 'acc-pvasquez-02',
      displayName: 'Priya Vasquez, CQA',
      role: 'QA_APPROVER',
      teamName: 'Independent Regulatory QA',
      teamId: 'team-qa-regulatory'
    },
    candidateApprovers: [
      {
        accountId: 'acc-pvasquez-02',
        displayName: 'Priya Vasquez, CQA',
        role: 'QA_APPROVER',
        teamName: 'Independent Regulatory QA',
        teamId: 'team-qa-regulatory'
      }
    ],
    capas: [
      {
        id: 'CAPA-512-A',
        title: 'Header Potting Resin Viscosity Marginal Hold',
        severity: 'MAJOR',
        state: 'IN_CONTAINMENT',
        slaHoursRemaining: 22,
        rootCauseSummary: 'Polyurethane ratio pump recalibration in progress'
      }
    ],
    sops: [
      {
        id: 'SOP-DIAL-88',
        title: 'LAL Endotoxin & Pressure-Decay Leak Qualification',
        revision: 'Rev 7.0',
        expectedRevision: 'Rev 7.0',
        approved: true,
        confluencePageId: 'CONF-88912',
        ebrLinked: true
      }
    ],
    supplierLots: [
      {
        id: 'SUP-PSF-610',
        materialName: 'Polysulfone Hollow-Fiber Bundle',
        supplierName: 'Membrana Medical GmbH',
        coaVerified: false,
        quarantineState: 'QUARANTINED',
        affectedUnits: 1800
      }
    ],
    cleanroom: {
      isoClass: 'ISO Class 7',
      particulatePass: true,
      microbialPass: true,
      calibrationValid: true,
      calibrationHoursToExpiry: 44,
      excursionNotes: null
    },
    lineageNodes: [
      {
        id: 'SUP-PSF-610',
        tier: 'SUPPLIER_LOT',
        tierNumber: 1,
        label: 'Polysulfone Fiber (SUP-PSF-610)',
        facilityOrPartner: 'Membrana Medical',
        unitCount: 1800,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SUB-POT-512',
        tier: 'SUB_ASSEMBLY',
        tierNumber: 2,
        label: 'Urethane Potted Bundle #512',
        facilityOrPartner: 'Minneapolis Line D1',
        unitCount: 1800,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'LOT-MED-512',
        tier: 'FINISHED_LOT',
        tierNumber: 3,
        label: 'Dialysis Cartridge Lot 512 (Cage Hold)',
        facilityOrPartner: 'Minneapolis QA Cage',
        unitCount: 1800,
        status: 'QUARANTINED',
        criticalRecallRisk: false
      },
      {
        id: 'SHP-FRES-02',
        tier: 'SHIPMENT',
        tierNumber: 4,
        label: 'Staged Regional Renal Depot (Not Dispatched)',
        facilityOrPartner: 'Chicago Hub',
        unitCount: 0,
        status: 'CONTAINED',
        criticalRecallRisk: false
      }
    ],
    lineageEdges: [
      { from: 'SUP-PSF-610', to: 'SUB-POT-512', relation: 'spun_into' },
      { from: 'SUB-POT-512', to: 'LOT-MED-512', relation: 'potted_into' },
      { from: 'LOT-MED-512', to: 'SHP-FRES-02', relation: 'held_before_ship' }
    ],
    initialLedgerSeed: [
      {
        timestamp: '2026-12-01T11:30:00Z',
        lotId: 'LOT-MED-512',
        issueKey: 'CAPA-512',
        verdict: 'HOLD_QUARANTINE',
        signerId: 'acc-pvasquez-02',
        signerName: 'Priya Vasquez, CQA',
        signerRole: 'Independent Regulatory QA',
        meaning: 'Pre-Release CoA Hold',
        rationale: 'Awaiting Membrana CoA upload and pump calibration renewal before shipment.'
      }
    ]
  }
];

export function findLotByKeyOrId(
  lots: readonly LotRecord[],
  lotOrIssueKey?: string | null
): LotRecord {
  if (!lotOrIssueKey) return lots[0];
  const normalized = lotOrIssueKey.trim().toUpperCase();
  const match = lots.find(
    (l) => l.lotId.toUpperCase() === normalized || l.issueKey.toUpperCase() === normalized
  );
  return match ?? lots[0];
}

export function buildInitialLedgers(
  lots: readonly LotRecord[]
): Record<string, AuditLedgerEntry[]> {
  const result: Record<string, AuditLedgerEntry[]> = {};
  for (const lot of lots) {
    result[lot.lotId] = buildLedgerChain(lot.initialLedgerSeed);
  }
  return result;
}
