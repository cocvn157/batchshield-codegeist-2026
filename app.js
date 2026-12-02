import{e as se}from"./chunk-65QTY233.js";var re="0".repeat(64),Be=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function O(e,t){return e>>>t|e<<32-t}function _e(e){if(typeof TextEncoder<"u")return new TextEncoder().encode(e);let t=[];for(let a=0;a<e.length;a++){let i=e.charCodeAt(a);if(i<128)t.push(i);else if(i<2048)t.push(192|i>>6,128|i&63);else if(i>=55296&&i<=56319&&a+1<e.length){let l=e.charCodeAt(++a),n=65536+(i-55296<<10|l-56320);t.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|n&63)}else t.push(224|i>>12,128|i>>6&63,128|i&63)}return new Uint8Array(t)}function Ie(e){let t=_e(e),a=t.length*8,i=Math.ceil((t.length+9)/64)*64,l=new Uint8Array(i);l.set(t),l[t.length]=128;let n=new DataView(l.buffer),o=Math.floor(a/4294967296),v=a>>>0;n.setUint32(i-8,o,!1),n.setUint32(i-4,v,!1);let I=1779033703,R=3144134277,u=1013904242,c=2773480762,A=1359893119,r=2600822924,E=528734635,f=1541459225,h=new Uint32Array(64);for(let y=0;y<i;y+=64){for(let S=0;S<16;S++)h[S]=n.getUint32(y+S*4,!1);for(let S=16;S<64;S++){let V=O(h[S-15],7)^O(h[S-15],18)^h[S-15]>>>3,q=O(h[S-2],17)^O(h[S-2],19)^h[S-2]>>>10;h[S]=h[S-16]+V+h[S-7]+q>>>0}let m=I,P=R,L=u,b=c,g=A,C=r,w=E,T=f;for(let S=0;S<64;S++){let V=O(g,6)^O(g,11)^O(g,25),q=g&C^~g&w,H=T+V+q+Be[S]+h[S]>>>0,Q=O(m,2)^O(m,13)^O(m,22),U=m&P^m&L^P&L,F=Q+U>>>0;T=w,w=C,C=g,g=b+H>>>0,b=L,L=P,P=m,m=H+F>>>0}I=I+m>>>0,R=R+P>>>0,u=u+L>>>0,c=c+b>>>0,A=A+g>>>0,r=r+C>>>0,E=E+w>>>0,f=f+T>>>0}return[I,R,u,c,A,r,E,f].map(y=>y.toString(16).padStart(8,"0")).join("")}function Ae(e){return JSON.stringify({sequence:e.sequence,timestamp:e.timestamp,lotId:e.lotId,issueKey:e.issueKey,verdict:e.verdict,signerId:e.signerId,signerName:e.signerName,signerRole:e.signerRole,meaning:e.meaning,rationale:e.rationale,prevHash:e.prevHash})}function Le(e){let t=[];for(let a of e)t=oe(t,a);return t}function oe(e,t){let a=e.length+1,i=e.length===0?re:e[e.length-1].entryHash,l={sequence:a,timestamp:t.timestamp,lotId:t.lotId,issueKey:t.issueKey,verdict:t.verdict,signerId:t.signerId,signerName:t.signerName,signerRole:t.signerRole,meaning:t.meaning,rationale:t.rationale,prevHash:i},n=Ie(Ae(l));return[...e,{...l,entryHash:n}]}function x(e){if(e.length===0)return{valid:!0,checkedCount:0,brokenIndex:null,failureReason:null,expectedHash:null,actualHash:null,headHash:re};for(let t=0;t<e.length;t++){let a=e[t],i=t===0?re:e[t-1].entryHash;if(a.sequence!==t+1)return{valid:!1,checkedCount:t+1,brokenIndex:t,failureReason:`Sequence discontinuity at index ${t}: expected ${t+1}, got ${a.sequence}`,expectedHash:i,actualHash:a.prevHash,headHash:e[e.length-1].entryHash};if(a.prevHash!==i)return{valid:!1,checkedCount:t+1,brokenIndex:t,failureReason:`Previous hash mismatch at entry #${a.sequence}`,expectedHash:i,actualHash:a.prevHash,headHash:e[e.length-1].entryHash};let{entryHash:l,...n}=a,o=Ie(Ae(n));if(o!==l)return{valid:!1,checkedCount:t+1,brokenIndex:t,failureReason:`SHA-256 digest mismatch at entry #${a.sequence} (payload tampered)`,expectedHash:o,actualHash:l,headHash:e[e.length-1].entryHash}}return{valid:!0,checkedCount:e.length,brokenIndex:null,failureReason:null,expectedHash:null,actualHash:null,headHash:e[e.length-1].entryHash}}function Ee(e,t,a){return e.map((i,l)=>l===t?{...i,rationale:a}:{...i})}function be(e,t,a){let i=x(a),l=e.gates.map(o=>`| ${o.name} | ${o.score}/${o.weight} | ${o.status} | ${o.findings.join("; ")||"All checks nominal"} |`).join(`
`),n=a.map(o=>`- #${o.sequence} [${o.timestamp}] ${o.verdict} by ${o.signerName} (${o.signerId}) \u2014 \`${o.entryHash.slice(0,16)}...\``).join(`
`);return[`# BatchShield QA Quality & Release Dossier \u2014 ${e.lotId}`,"",`- **Jira Issue:** ${e.issueKey}`,`- **Plant:** ${e.plantId}`,`- **Product:** ${e.productName}`,`- **Release Score:** ${e.score}/100`,`- **Verdict:** ${e.verdict}`,`- **Dual-Signatory SoD:** ${e.sodCheck.compliant?"COMPLIANT":`VIOLATION (${e.sodCheck.conflictReason})`} `,`- **4-Tier Recall Exposure:** ${t.uncontainedShippedUnits} uncontained shipped units (${t.containmentPct}% contained, SLA: ${t.recallSlaTier})`,`- **21 CFR Part 11 Chain Integrity:** ${i.valid?"VERIFIED":`FAILED at #${(i.brokenIndex??0)+1}`}`,"","## 6-Gate Compliance Breakdown","| Gate | Score | Status | Findings |","|---|---:|---|---|",l,"","## 21 CFR Part 11 Hash-Chained Audit Ledger",n||"- No electronic attestations recorded yet."].join(`
`)}function Re(e,t,a){let i=x(a),l=a[a.length-1];return{type:"doc",version:1,content:[{type:"heading",attrs:{level:2},content:[{type:"text",text:`BatchShield QA Release Packet \u2014 ${e.lotId} (${e.verdict})`}]},{type:"paragraph",content:[{type:"text",text:`Issue ${e.issueKey} | Plant ${e.plantId} | Score ${e.score}/100 | Containment ${t.containmentPct}% (${t.uncontainedShippedUnits} uncontained shipped units) | Recall SLA: ${t.recallSlaTier}`}]},{type:"bulletList",content:e.gates.map(n=>({type:"listItem",content:[{type:"paragraph",content:[{type:"text",text:`${n.name}: ${n.score}/${n.weight} [${n.status}] \u2014 ${n.findings.join("; ")||"Nominal"}`}]}]}))},{type:"paragraph",content:[{type:"text",text:`Teamwork Graph Dual-Signatory SoD: ${e.sodCheck.compliant?`Verified (${e.sodCheck.qaApproverName} != ${e.sodCheck.deviationOwnerName})`:`Conflict (${e.sodCheck.conflictReason})`}. 21 CFR Part 11 Chain: ${i.valid?"VALID":"TAMPER DETECTED"}${l?` | Head SHA-256: ${l.entryHash}`:""}.`}]}]}}var Y={SUPPLIER_LOT:1,SUB_ASSEMBLY:2,FINISHED_LOT:3,SHIPMENT:4};function N(e,t=4){let a=Math.max(1,Math.min(4,Math.floor(t))),i=new Map;for(let g of e.lineageNodes)i.set(g.id,g);let l=new Map;for(let g of e.lineageEdges)l.has(g.from)||l.set(g.from,[]),l.get(g.from).push(g);let n=e.lineageNodes.filter(g=>g.tier==="SUPPLIER_LOT"),o=(n.length>0?n:e.lineageNodes.slice(0,1)).map(g=>g.id),v=new Set(o),I=[],R=[],u=[],c=0;for(;c<o.length;){let g=o[c++],C=i.get(g);if(!C||Y[C.tier]>a)continue;u.push(C);let w=l.get(g)??[];for(let T of w){let S=i.get(T.to);if(S&&!(Y[S.tier]>a)){if(v.has(T.to)){Y[S.tier]<=Y[C.tier]?R.push(T):I.push(T);continue}v.add(T.to),I.push(T),o.push(T.to)}}}let A={SUPPLIER_LOT:[],SUB_ASSEMBLY:[],FINISHED_LOT:[],SHIPMENT:[]},r=1;for(let g of u)A[g.tier].push(g),g.tierNumber>r&&(r=g.tierNumber);let E=A.SHIPMENT.length>0||A.FINISHED_LOT.length>0?[...A.FINISHED_LOT,...A.SHIPMENT]:u,f=0,h=0,y=0,m=0;for(let g of E)g.status==="QUARANTINED"||g.status==="CONTAINED"?f+=g.unitCount:g.status==="EXPOSED_SHIPPED"?(h+=g.unitCount,g.tier==="SHIPMENT"&&g.criticalRecallRisk&&m++):g.status==="CLEARED"&&(y+=g.unitCount);let P=f+h,L=P===0?100:Math.round(f/P*100),b="NONE";return m>0||e.activeRecallFlag?b="CLASS_I_24H":h>0?b="CLASS_II_72H":f>0&&(b="CONTAINED_INTERNAL"),{rootLotId:e.lotId,maxTierTraversed:r,cycleSafe:!0,cycleDetectedEdges:R,nodes:u,edges:I,nodesByTier:A,totalExposedUnits:P,quarantinedUnits:f,uncontainedShippedUnits:h,clearedUnits:y,containmentPct:L,criticalShipmentsAffected:m,recallSlaTier:b}}var Pe=[{lotId:"LOT-MED-409",issueKey:"CAPA-409",projectKey:"CAPA",plantId:"MED-PLANT-01",plantName:"Minneapolis Sterile MedTech Facility",productName:"NeuroFlow Steerable Balloon Catheter (7Fr)",industryDomain:"MEDTECH",standards:["FDA_21CFR_820","ISO_13485"],batchSizeUnits:2400,updatedAt:"2026-12-02T08:45:00Z",activeRecallFlag:!1,deviationOwner:{accountId:"acc-mchen-01",displayName:"Dr. Marcus Chen",role:"DEVIATION_OWNER",teamName:"Sterile Catheter Manufacturing",teamId:"team-mfg-sterile"},qaApprover:{accountId:"acc-mchen-01",displayName:"Dr. Marcus Chen",role:"QA_APPROVER",teamName:"Sterile Catheter Manufacturing",teamId:"team-mfg-sterile"},candidateApprovers:[{accountId:"acc-pvasquez-02",displayName:"Priya Vasquez, CQA",role:"QA_APPROVER",teamName:"Independent Regulatory QA",teamId:"team-qa-regulatory"},{accountId:"acc-hnakamura-03",displayName:"Hiroshi Nakamura, RAC",role:"SITE_DIRECTOR",teamName:"Quality Systems Governance",teamId:"team-qs-gov"}],capas:[{id:"CAPA-409-B",title:"EO Sterilization Biological Indicator Margin Drift",severity:"CRITICAL",state:"OPEN",slaHoursRemaining:18,rootCauseSummary:"Chamber humidity sensor lag during pre-conditioning dwell"},{id:"CAPA-409-C",title:"Pouch Peel-Strength Statistical Sample Outlier",severity:"MINOR",state:"CLOSED",slaHoursRemaining:36,rootCauseSummary:"Heat-sealer jaw #2 thermocouple variance (+2.1 C)"}],sops:[{id:"SOP-STER-104",title:"Ethylene Oxide Sterilization Cycle Validation",revision:"Rev 4.2",expectedRevision:"Rev 4.2",approved:!0,confluencePageId:"CONF-88210",ebrLinked:!0},{id:"SOP-PK-209",title:"Tyvek Sterile Barrier Seal Integrity Inspection",revision:"Rev 2.1",expectedRevision:"Rev 2.1",approved:!1,confluencePageId:"CONF-88245",ebrLinked:!0}],supplierLots:[{id:"SUP-RES-8812",materialName:"Pebax 7233 Medical Elastomer Resin",supplierName:"Arkema MedPolymer Corp",coaVerified:!0,quarantineState:"DEFECT_SUSPECT",affectedUnits:1450},{id:"SUP-TYV-1190",materialName:"DuPont Tyvek 1073B Sterile Pouch",supplierName:"Oliver Healthcare Packaging",coaVerified:!0,quarantineState:"RELEASED",affectedUnits:950}],cleanroom:{isoClass:"ISO Class 7",particulatePass:!0,microbialPass:!0,calibrationValid:!0,calibrationHoursToExpiry:190,excursionNotes:null},lineageNodes:[{id:"SUP-RES-8812",tier:"SUPPLIER_LOT",tierNumber:1,label:"Pebax 7233 Resin (SUP-RES-8812)",facilityOrPartner:"Arkema MedPolymer",unitCount:1450,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SUP-TYV-1190",tier:"SUPPLIER_LOT",tierNumber:1,label:"Tyvek 1073B Pouch (SUP-TYV-1190)",facilityOrPartner:"Oliver Healthcare",unitCount:950,status:"CLEARED",criticalRecallRisk:!1},{id:"SUB-EXT-409A",tier:"SUB_ASSEMBLY",tierNumber:2,label:"Braided Shaft Extrusion #409A",facilityOrPartner:"Line B2 \u2014 Minneapolis",unitCount:1450,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SUB-BAL-409B",tier:"SUB_ASSEMBLY",tierNumber:2,label:"Distal Balloon Weld #409B",facilityOrPartner:"Line B4 \u2014 Minneapolis",unitCount:950,status:"CLEARED",criticalRecallRisk:!1},{id:"LOT-MED-409",tier:"FINISHED_LOT",tierNumber:3,label:"Finished Catheter Lot 409 (Vault Hold)",facilityOrPartner:"Minneapolis Distribution Cage",unitCount:1850,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SHP-JHU-09",tier:"SHIPMENT",tierNumber:4,label:"Johns Hopkins Cath Lab Eval Pack",facilityOrPartner:"Baltimore, MD",unitCount:350,status:"EXPOSED_SHIPPED",criticalRecallRisk:!0},{id:"SHP-MGH-14",tier:"SHIPMENT",tierNumber:4,label:"Mass General Vascular Buffer",facilityOrPartner:"Boston, MA",unitCount:200,status:"QUARANTINED",criticalRecallRisk:!1}],lineageEdges:[{from:"SUP-RES-8812",to:"SUB-EXT-409A",relation:"extruded_into"},{from:"SUP-TYV-1190",to:"SUB-BAL-409B",relation:"packaged_with"},{from:"SUB-EXT-409A",to:"LOT-MED-409",relation:"assembled_into"},{from:"SUB-BAL-409B",to:"LOT-MED-409",relation:"assembled_into"},{from:"LOT-MED-409",to:"SHP-JHU-09",relation:"shipped_to"},{from:"LOT-MED-409",to:"SHP-MGH-14",relation:"staged_at"}],initialLedgerSeed:[{timestamp:"2026-12-01T14:20:00Z",lotId:"LOT-MED-409",issueKey:"CAPA-409",verdict:"HOLD_QUARANTINE",signerId:"acc-pvasquez-02",signerName:"Priya Vasquez, CQA",signerRole:"Independent Regulatory QA",meaning:"Initial Quarantine Hold Entry",rationale:"Placed lot on automatic quarantine pending CAPA-409-B EO cycle review."}]},{lotId:"LOT-PHM-218",issueKey:"CAPA-218",projectKey:"CAPA",plantId:"PHM-COLD-02",plantName:"Raleigh Biologics Fill-Finish Site",productName:"Vaxira-mAb Subcutaneous Vial 150mg/mL",industryDomain:"PHARMA_BIOLOGICS",standards:["FDA_21CFR_211","EU_ANNEX_11"],batchSizeUnits:4800,updatedAt:"2026-12-02T09:05:00Z",activeRecallFlag:!0,deviationOwner:{accountId:"acc-srodriguez-04",displayName:"Sofia Rodriguez, MS",role:"DEVIATION_OWNER",teamName:"Cold-Chain Logistics QA",teamId:"team-phm-cold"},qaApprover:{accountId:"acc-dkim-05",displayName:"Dr. Daniel Kim, QP",role:"QA_APPROVER",teamName:"Qualified Person Release Board",teamId:"team-phm-qp"},candidateApprovers:[{accountId:"acc-dkim-05",displayName:"Dr. Daniel Kim, QP",role:"QA_APPROVER",teamName:"Qualified Person Release Board",teamId:"team-phm-qp"},{accountId:"acc-pvasquez-02",displayName:"Priya Vasquez, CQA",role:"QA_APPROVER",teamName:"Independent Regulatory QA",teamId:"team-qa-regulatory"}],capas:[{id:"CAPA-218-A",title:"3.8h Cold-Chain Excursion Above 8.0 C on Lane I-95",severity:"CRITICAL",state:"OPEN",slaHoursRemaining:4,rootCauseSummary:"Passive shipper PCM gel pack pre-conditioning error at 3PL hub"},{id:"CAPA-218-B",title:"Elastomer Vial Stopper Silicone Micro-Droplet Shift",severity:"MAJOR",state:"OPEN",slaHoursRemaining:16,rootCauseSummary:"Supplier curing oven zone-3 drift on batch SUP-VIAL-304"}],sops:[{id:"SOP-COLD-19",title:"2-8 C Biologics Lane Excursion Stability Assessment",revision:"Rev 3.1",expectedRevision:"Rev 3.4",approved:!1,confluencePageId:"CONF-91004",ebrLinked:!1},{id:"SOP-ASEP-07",title:"ISO 5 Aseptic Filling Environmental Monitoring",revision:"Rev 6.0",expectedRevision:"Rev 6.0",approved:!0,confluencePageId:"CONF-91012",ebrLinked:!0}],supplierLots:[{id:"SUP-VIAL-304",materialName:"2R Type-I Borosilicate Vials & FluroTec Stoppers",supplierName:"West Pharma Components",coaVerified:!1,quarantineState:"DEFECT_SUSPECT",affectedUnits:4800}],cleanroom:{isoClass:"ISO Class 5",particulatePass:!0,microbialPass:!1,calibrationValid:!0,calibrationHoursToExpiry:48,excursionNotes:"3.8h thermal excursion peak 11.4 C recorded by TempTale logger TT-9941"},lineageNodes:[{id:"SUP-VIAL-304",tier:"SUPPLIER_LOT",tierNumber:1,label:"FluroTec Stoppers (SUP-VIAL-304)",facilityOrPartner:"West Pharma",unitCount:4800,status:"QUARANTINED",criticalRecallRisk:!0},{id:"SUB-FILL-218",tier:"SUB_ASSEMBLY",tierNumber:2,label:"Aseptic Fill Line 1 Bulk Vials",facilityOrPartner:"Raleigh Suite A",unitCount:4800,status:"QUARANTINED",criticalRecallRisk:!0},{id:"LOT-PHM-218",tier:"FINISHED_LOT",tierNumber:3,label:"Vaxira-mAb Finished Lot 218 (Depot Hold)",facilityOrPartner:"Raleigh Cold Vault",unitCount:2200,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SHP-MAYO-04",tier:"SHIPMENT",tierNumber:4,label:"Mayo Clinic Infusion Pharmacy",facilityOrPartner:"Rochester, MN",unitCount:1400,status:"EXPOSED_SHIPPED",criticalRecallRisk:!0},{id:"SHP-CLEV-11",tier:"SHIPMENT",tierNumber:4,label:"Cleveland Clinic Specialty Oncology",facilityOrPartner:"Cleveland, OH",unitCount:1200,status:"EXPOSED_SHIPPED",criticalRecallRisk:!0}],lineageEdges:[{from:"SUP-VIAL-304",to:"SUB-FILL-218",relation:"stoppered_on"},{from:"SUB-FILL-218",to:"LOT-PHM-218",relation:"packaged_into"},{from:"LOT-PHM-218",to:"SHP-MAYO-04",relation:"cold_shipped"},{from:"LOT-PHM-218",to:"SHP-CLEV-11",relation:"cold_shipped"}],initialLedgerSeed:[{timestamp:"2026-12-01T19:10:00Z",lotId:"LOT-PHM-218",issueKey:"CAPA-218",verdict:"RECALL_ESCALATE",signerId:"acc-dkim-05",signerName:"Dr. Daniel Kim, QP",signerRole:"Qualified Person",meaning:"Class I Recall Escalation Notice",rationale:"Thermal excursion > 8C exceeds stability budget; initiating clinic quarantine notice."}]},{lotId:"LOT-AUTO-771",issueKey:"CAPA-771",projectKey:"CAPA",plantId:"AUTO-PWR-03",plantName:"Austin EV Powertrain Module Plant",productName:"800V SiC Traction Inverter IGBT Module",industryDomain:"EV_AUTOMOTIVE",standards:["IATF_16949"],batchSizeUnits:3200,updatedAt:"2026-12-02T07:55:00Z",activeRecallFlag:!1,deviationOwner:{accountId:"acc-ksato-06",displayName:"Kenji Sato, PE",role:"DEVIATION_OWNER",teamName:"Power Electronics Assembly",teamId:"team-auto-pwr"},qaApprover:{accountId:"acc-erostova-07",displayName:"Elena Rostova, IATF Lead",role:"QA_APPROVER",teamName:"Automotive Reliability QA",teamId:"team-auto-qa"},candidateApprovers:[{accountId:"acc-erostova-07",displayName:"Elena Rostova, IATF Lead",role:"QA_APPROVER",teamName:"Automotive Reliability QA",teamId:"team-auto-qa"}],capas:[{id:"CAPA-771-A",title:"Ultrasonic Ribbon-Bond Pull-Force Transient Check",severity:"MINOR",state:"CLOSED",slaHoursRemaining:48,rootCauseSummary:"Replaced ultrasonic transducer horn; 100% AOI shear re-test passed"}],sops:[{id:"SOP-IGBT-42",title:"SiC Die-Attach Void X-Ray & Pull-Test Release Criteria",revision:"Rev 5.1",expectedRevision:"Rev 5.1",approved:!0,confluencePageId:"CONF-77401",ebrLinked:!0}],supplierLots:[{id:"SUP-DBC-119",materialName:"AlN Direct-Bonded Copper Ceramic Substrate",supplierName:"Rogers Curamik GmbH",coaVerified:!0,quarantineState:"RELEASED",affectedUnits:3200}],cleanroom:{isoClass:"ISO Class 6",particulatePass:!0,microbialPass:!0,calibrationValid:!0,calibrationHoursToExpiry:640,excursionNotes:null},lineageNodes:[{id:"SUP-DBC-119",tier:"SUPPLIER_LOT",tierNumber:1,label:"AlN DBC Substrate (SUP-DBC-119)",facilityOrPartner:"Rogers Curamik",unitCount:3200,status:"CLEARED",criticalRecallRisk:!1},{id:"SUB-DIE-771",tier:"SUB_ASSEMBLY",tierNumber:2,label:"Sintered SiC Half-Bridge Stack",facilityOrPartner:"Austin Cleanbay 3",unitCount:3200,status:"CLEARED",criticalRecallRisk:!1},{id:"LOT-AUTO-771",tier:"FINISHED_LOT",tierNumber:3,label:"800V Inverter Lot 771 (Released)",facilityOrPartner:"Austin Finished Staging",unitCount:1200,status:"CLEARED",criticalRecallRisk:!1},{id:"SHP-OEM-01",tier:"SHIPMENT",tierNumber:4,label:"Gigafactory Drivetrain Line 2",facilityOrPartner:"Austin, TX",unitCount:2e3,status:"CLEARED",criticalRecallRisk:!1}],lineageEdges:[{from:"SUP-DBC-119",to:"SUB-DIE-771",relation:"sintered_onto"},{from:"SUB-DIE-771",to:"LOT-AUTO-771",relation:"encapsulated_into"},{from:"LOT-AUTO-771",to:"SHP-OEM-01",relation:"delivered_to"}],initialLedgerSeed:[{timestamp:"2026-12-01T16:40:00Z",lotId:"LOT-AUTO-771",issueKey:"CAPA-771",verdict:"LOT_APPROVED",signerId:"acc-erostova-07",signerName:"Elena Rostova, IATF Lead",signerRole:"Automotive Reliability QA",meaning:"PPAP / IATF Lot Release Attestation",rationale:"100% X-ray void inspection < 1.2%; CAPA-771-A verified closed."}]},{lotId:"LOT-MED-512",issueKey:"CAPA-512",projectKey:"CAPA",plantId:"MED-PLANT-01",plantName:"Minneapolis Sterile MedTech Facility",productName:"RenalPure High-Flux Dialysis Cartridge",industryDomain:"MEDTECH",standards:["FDA_21CFR_820","ISO_13485"],batchSizeUnits:1800,updatedAt:"2026-12-02T08:15:00Z",activeRecallFlag:!1,deviationOwner:{accountId:"acc-tnguyen-08",displayName:"Thao Nguyen, BME",role:"DEVIATION_OWNER",teamName:"Membrane Fiber Spinning",teamId:"team-mfg-membrane"},qaApprover:{accountId:"acc-pvasquez-02",displayName:"Priya Vasquez, CQA",role:"QA_APPROVER",teamName:"Independent Regulatory QA",teamId:"team-qa-regulatory"},candidateApprovers:[{accountId:"acc-pvasquez-02",displayName:"Priya Vasquez, CQA",role:"QA_APPROVER",teamName:"Independent Regulatory QA",teamId:"team-qa-regulatory"}],capas:[{id:"CAPA-512-A",title:"Header Potting Resin Viscosity Marginal Hold",severity:"MAJOR",state:"IN_CONTAINMENT",slaHoursRemaining:22,rootCauseSummary:"Polyurethane ratio pump recalibration in progress"}],sops:[{id:"SOP-DIAL-88",title:"LAL Endotoxin & Pressure-Decay Leak Qualification",revision:"Rev 7.0",expectedRevision:"Rev 7.0",approved:!0,confluencePageId:"CONF-88912",ebrLinked:!0}],supplierLots:[{id:"SUP-PSF-610",materialName:"Polysulfone Hollow-Fiber Bundle",supplierName:"Membrana Medical GmbH",coaVerified:!1,quarantineState:"QUARANTINED",affectedUnits:1800}],cleanroom:{isoClass:"ISO Class 7",particulatePass:!0,microbialPass:!0,calibrationValid:!0,calibrationHoursToExpiry:44,excursionNotes:null},lineageNodes:[{id:"SUP-PSF-610",tier:"SUPPLIER_LOT",tierNumber:1,label:"Polysulfone Fiber (SUP-PSF-610)",facilityOrPartner:"Membrana Medical",unitCount:1800,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SUB-POT-512",tier:"SUB_ASSEMBLY",tierNumber:2,label:"Urethane Potted Bundle #512",facilityOrPartner:"Minneapolis Line D1",unitCount:1800,status:"QUARANTINED",criticalRecallRisk:!1},{id:"LOT-MED-512",tier:"FINISHED_LOT",tierNumber:3,label:"Dialysis Cartridge Lot 512 (Cage Hold)",facilityOrPartner:"Minneapolis QA Cage",unitCount:1800,status:"QUARANTINED",criticalRecallRisk:!1},{id:"SHP-FRES-02",tier:"SHIPMENT",tierNumber:4,label:"Staged Regional Renal Depot (Not Dispatched)",facilityOrPartner:"Chicago Hub",unitCount:0,status:"CONTAINED",criticalRecallRisk:!1}],lineageEdges:[{from:"SUP-PSF-610",to:"SUB-POT-512",relation:"spun_into"},{from:"SUB-POT-512",to:"LOT-MED-512",relation:"potted_into"},{from:"LOT-MED-512",to:"SHP-FRES-02",relation:"held_before_ship"}],initialLedgerSeed:[{timestamp:"2026-12-01T11:30:00Z",lotId:"LOT-MED-512",issueKey:"CAPA-512",verdict:"HOLD_QUARANTINE",signerId:"acc-pvasquez-02",signerName:"Priya Vasquez, CQA",signerRole:"Independent Regulatory QA",meaning:"Pre-Release CoA Hold",rationale:"Awaiting Membrana CoA upload and pump calibration renewal before shipment."}]}];function D(e,t){if(!t)return e[0];let a=t.trim().toUpperCase();return e.find(l=>l.lotId.toUpperCase()===a||l.issueKey.toUpperCase()===a)??e[0]}function Ce(e){let t={};for(let a of e)t[a.lotId]=Le(a.initialLedgerSeed);return t}function K(e,t){let a=t>0?e/t:0;return a>=.85?"PASS":a>=.5?"WARN":"FAIL"}function j(e,t,a){return Math.max(t,Math.min(a,e))}function Ve(e){let t=e.deviationOwner,a=e.qaApprover,i=[`graph:user:${t.accountId}`,`graph:team:${t.teamId}`];return a?(i.push(`graph:user:${a.accountId}`,`graph:team:${a.teamId}`),a.accountId===t.accountId?{compliant:!1,deviationOwnerId:t.accountId,deviationOwnerName:t.displayName,qaApproverId:a.accountId,qaApproverName:a.displayName,conflictReason:`Self-approval violation: ${a.displayName} (${a.accountId}) is both deviation owner and QA approver`,teamworkGraphNodes:i}:{compliant:!0,deviationOwnerId:t.accountId,deviationOwnerName:t.displayName,qaApproverId:a.accountId,qaApproverName:a.displayName,conflictReason:null,teamworkGraphNodes:i}):{compliant:!1,deviationOwnerId:t.accountId,deviationOwnerName:t.displayName,qaApproverId:null,qaApproverName:null,conflictReason:"Independent QA approver is not assigned in Teamwork Graph",teamworkGraphNodes:i}}function M(e,t=[],a="2026-12-02T09:30:00Z"){let i=[],l=[],n=e.capas.filter(p=>p.state!=="CLOSED"),o=n.filter(p=>p.severity==="CRITICAL"),v=n.filter(p=>p.severity==="MAJOR"),I=n.filter(p=>p.severity==="MINOR"),R=o.length*14+v.length*7+I.length*3,u=j(25-R,0,25),c=n.length===0?["All lot CAPAs and deviations are closed"]:n.map(p=>`${p.id} (${p.severity}, ${p.state}): ${p.title}`);o.length>0&&(i.push(`${o.length} critical open CAPA(s): ${o.map(p=>p.id).join(", ")}`),l.push(`Resolve or contain critical CAPA ${o.map(p=>p.id).join(", ")}`));let A={id:"open_capas",name:"Open CAPAs & Deviations",weight:25,score:u,status:o.length>0?"FAIL":K(u,25),findings:c,citations:e.capas.map(p=>p.id)},r=0,E=[];for(let p of e.sops)p.approved||(r+=8,E.push(`${p.id} (${p.confluencePageId}) is unapproved`),l.push(`Approve Confluence SOP ${p.id} (${p.confluencePageId})`)),p.revision!==p.expectedRevision&&(r+=6,E.push(`${p.id} revision ${p.revision} lags required ${p.expectedRevision}`)),p.ebrLinked||(r+=6,E.push(`${p.id} is not linked to the electronic Batch Record`));e.sops.length===0&&(r=20,E.push("No Confluence SOPs linked to this lot"));let f=j(20-r,0,20);E.length===0&&E.push(`All ${e.sops.length} Confluence SOPs approved at current revision and eBR-linked`);let h={id:"sop_traceability",name:"Confluence SOP & Batch Record Traceability",weight:20,score:f,status:K(f,20),findings:E,citations:e.sops.map(p=>`${p.id}@${p.confluencePageId}`)},y=0,m=[];for(let p of e.supplierLots)p.quarantineState==="DEFECT_SUSPECT"?(y+=12,m.push(`${p.id} (${p.materialName}) flagged DEFECT_SUSPECT (${p.affectedUnits} units)`),i.push(`Unquarantined suspect supplier lot ${p.id}`),l.push(`Quarantine supplier lot ${p.id} and downstream sub-assemblies`)):p.quarantineState==="QUARANTINED"&&(y+=4,m.push(`${p.id} held in physical quarantine (${p.affectedUnits} units isolated)`)),p.coaVerified||(y+=6,m.push(`${p.id} missing verified Certificate of Analysis (CoA)`),l.push(`Verify CoA for supplier lot ${p.id}`));let P=e.lineageNodes.filter(p=>p.tier==="SHIPMENT"&&p.status==="EXPOSED_SHIPPED");P.length>0&&(y+=Math.min(10,P.length*4),m.push(`${P.length} downstream shipment node(s) still EXPOSED_SHIPPED (${P.reduce((p,ne)=>p+ne.unitCount,0)} units)`));let L=j(20-y,0,20);m.length===0&&m.push(`All ${e.supplierLots.length} supplier lots CoA-verified and released`);let b={id:"supplier_quarantine",name:"Supplier Lot Quarantine & Containment",weight:20,score:L,status:P.length>0||L<10?"FAIL":K(L,20),findings:m,citations:e.supplierLots.map(p=>p.id)},g=0,C=[];e.cleanroom.particulatePass||(g+=7,C.push(`${e.cleanroom.isoClass} particulate limit exceeded`)),e.cleanroom.microbialPass||(g+=7,C.push(`${e.cleanroom.isoClass} microbial bioburden check failed`)),e.cleanroom.calibrationValid?e.cleanroom.calibrationHoursToExpiry<=72&&(g+=3,C.push(`Instrument calibration expires in ${e.cleanroom.calibrationHoursToExpiry}h`)):(g+=6,C.push("Critical metrology calibration certificate expired")),e.cleanroom.excursionNotes&&(g+=4,C.push(e.cleanroom.excursionNotes),l.push("Complete environmental excursion impact assessment"));let w=j(15-g,0,15);C.length===0&&C.push(`${e.cleanroom.isoClass} particulate/microbial pass & calibration valid`);let T={id:"cleanroom_calibration",name:"Cleanroom & Calibration Evidence",weight:15,score:w,status:K(w,15),findings:C,citations:[e.cleanroom.isoClass]},S=Ve(e),V=S.compliant?10:0;S.compliant||(i.push(S.conflictReason??"Teamwork Graph Separation-of-Duties failure"),l.push("Reassign QA approver in Teamwork Graph to an independent QA signatory"));let q={id:"dual_signatory_sod",name:"Teamwork Graph Dual-Signatory SoD",weight:10,score:V,status:S.compliant?"PASS":"FAIL",findings:S.compliant?[`Verified independent QA approver ${S.qaApproverName} != deviation owner ${S.deviationOwnerName}`]:[S.conflictReason??"Dual-signatory SoD conflict"],citations:S.teamworkGraphNodes},H=x(t),Q=n.length>0?Math.min(...n.map(p=>p.slaHoursRemaining)):999,U=0,F=[];H.valid?t.length===0?(U+=3,F.push("Awaiting initial 21 CFR Part 11 electronic attestation")):F.push(`SHA-256 chain verified across ${t.length} attestation(s)`):(U+=10,F.push(H.failureReason??"21 CFR Part 11 ledger hash chain invalid"),i.push("21 CFR Part 11 hash chain integrity failure")),Q<=0?(U+=5,F.push("CAPA regulatory response SLA breached")):Q<=12&&(U+=2,F.push(`CAPA SLA window critical (${Q}h remaining)`));let ye=j(10-U,0,10),Fe={id:"cfr_audit_sla",name:"21 CFR Part 11 Audit Trail & SLA",weight:10,score:ye,status:H.valid?K(ye,10):"FAIL",findings:F,citations:[H.headHash.slice(0,16)]},Se=[A,h,b,T,q,Fe],ie=Se.reduce((p,ne)=>p+ne.score,0),Ue=e.lineageNodes.filter(p=>p.tier==="SHIPMENT"&&p.status==="EXPOSED_SHIPPED"&&p.criticalRecallRisk),X;return e.activeRecallFlag||ie<45||Ue.length>=2?X="RECALL_ESCALATE":ie>=85&&S.compliant&&o.length===0&&H.valid?X="LOT_APPROVED":X="HOLD_QUARANTINE",{lotId:e.lotId,issueKey:e.issueKey,plantId:e.plantId,productName:e.productName,score:ie,verdict:X,gates:Se,sodCheck:S,criticalOpenCapas:o.length,blockers:i,recommendedActions:l,evaluatedAt:a}}function le(e,t,a){let i=a?.trim().toUpperCase(),n=(i&&i!=="ALL"&&i!=="CAPA"?e.filter(o=>o.plantId.toUpperCase()===i||o.projectKey.toUpperCase()===i||o.industryDomain.toUpperCase()===i):[...e]).map(o=>{let v=t[o.lotId]??[],I=M(o,v),R=N(o,4);return{lotId:o.lotId,issueKey:o.issueKey,plantId:o.plantId,productName:o.productName,industryDomain:o.industryDomain,score:I.score,verdict:I.verdict,criticalOpenCapas:I.criticalOpenCapas,uncontainedShippedUnits:R.uncontainedShippedUnits,containmentPct:R.containmentPct,sodCompliant:I.sodCheck.compliant,recallSlaTier:R.recallSlaTier}});return n.sort((o,v)=>o.score-v.score||v.uncontainedShippedUnits-o.uncontainedShippedUnits),n}function ce(e,t,a){let i=a.nowIso??"2026-12-02T09:30:00Z";if(e==="evaluate-lot-release"){let f=String(t.lotOrIssueKey??"LOT-MED-409"),h=D(a.lots,f),y=a.ledgers[h.lotId]??[],m=M(h,y,i),P=[{step:1,phase:"Resolve Lot & Jira Issue",summary:`Resolved ${f} to ${h.lotId} (${h.issueKey}) at ${h.plantId}.`,citations:[h.lotId,h.issueKey,h.plantId]},{step:2,phase:"Score CAPAs & Confluence SOPs",summary:`Gate 1 CAPAs scored ${m.gates[0].score}/25; Gate 2 Confluence SOPs scored ${m.gates[1].score}/20.`,citations:[...h.capas.map(L=>L.id),...h.sops.map(L=>`${L.id}@${L.confluencePageId}`)]},{step:3,phase:"Verify Supplier Containment & Cleanroom",summary:`Gate 3 Supplier Containment ${m.gates[2].score}/20; Gate 4 ${h.cleanroom.isoClass} ${m.gates[3].score}/15.`,citations:[...h.supplierLots.map(L=>L.id),h.cleanroom.isoClass]},{step:4,phase:"Check Teamwork Graph Dual-Signatory SoD",summary:m.sodCheck.compliant?`SoD PASS: ${m.sodCheck.qaApproverName} != ${m.sodCheck.deviationOwnerName}.`:`SoD VIOLATION: ${m.sodCheck.conflictReason}.`,citations:m.sodCheck.teamworkGraphNodes},{step:5,phase:"Compute Regulatory Verdict",summary:`Final deterministic score ${m.score}/100 -> ${m.verdict} (${m.blockers.length} blocker(s)).`,citations:[m.verdict,...m.gates.map(L=>`${L.id}:${L.score}`)]}];return{tool:e,ok:!0,executedAt:i,reasoningTrace:P,payload:m}}if(e==="trace-supplier-lot-impact"){let f=String(t.lotOrIssueKey??"LOT-MED-409"),h=typeof t.maxTier=="number"?t.maxTier:4,y=D(a.lots,f),m=N(y,h),P=[{step:1,phase:"Anchor Tier-1 Supplier Roots",summary:`Anchored ${m.nodesByTier.SUPPLIER_LOT.length} supplier lot root(s) for ${y.lotId}.`,citations:m.nodesByTier.SUPPLIER_LOT.map(L=>L.id)},{step:2,phase:"Traverse Sub-Assemblies (Tier 2)",summary:`Mapped ${m.nodesByTier.SUB_ASSEMBLY.length} intermediate sub-assembly node(s) via cycle-safe BFS.`,citations:m.nodesByTier.SUB_ASSEMBLY.map(L=>L.id)},{step:3,phase:"Link Finished Lots (Tier 3)",summary:`Evaluated ${m.nodesByTier.FINISHED_LOT.length} finished batch node(s); quarantined ${m.quarantinedUnits} units.`,citations:m.nodesByTier.FINISHED_LOT.map(L=>L.id)},{step:4,phase:"Quantify Hospital/Clinic Shipments (Tier 4)",summary:`Detected ${m.uncontainedShippedUnits} uncontained shipped units across ${m.criticalShipmentsAffected} critical shipment(s).`,citations:m.nodesByTier.SHIPMENT.map(L=>`${L.id}:${L.status}`)},{step:5,phase:"Assign Recall SLA Tier",summary:`Containment ${m.containmentPct}% -> Recall SLA ${m.recallSlaTier}.`,citations:[m.recallSlaTier,`containment=${m.containmentPct}%`]}];return{tool:e,ok:!0,executedAt:i,reasoningTrace:P,payload:m}}if(e==="audit-plant-deviations"){let f=String(t.plantOrProjectKey??"CAPA"),h=Math.max(1,Math.min(25,Number(t.maxRecords??10))),y=le(a.lots,a.ledgers,f).slice(0,h),m=y.filter(b=>b.verdict==="RECALL_ESCALATE").length,P=y.filter(b=>b.verdict==="HOLD_QUARANTINE").length,L=[{step:1,phase:"Scope Plant & Jira Project",summary:`Scoped audit to filter '${f}' across ${y.length} active manufacturing lot(s).`,citations:y.map(b=>b.plantId)},{step:2,phase:"Aggregate Open CAPA & Exposure Signals",summary:"Evaluated 6 compliance gates and 4-tier shipment exposures per lot.",citations:y.map(b=>b.issueKey)},{step:3,phase:"Cross-Check Teamwork Graph SoD",summary:`Identified ${y.filter(b=>!b.sodCompliant).length} lot(s) with dual-signatory SoD conflicts.`,citations:y.filter(b=>!b.sodCompliant).map(b=>b.lotId)},{step:4,phase:"Rank Recall & Quarantine Priority",summary:`Found ${m} RECALL_ESCALATE and ${P} HOLD_QUARANTINE lot(s).`,citations:y.map(b=>`${b.lotId}:${b.verdict}`)},{step:5,phase:"Emit Prioritized Plant Radar",summary:`Highest-risk lot: ${y[0]?.lotId??"NONE"} (score ${y[0]?.score??0}/100).`,citations:y[0]?[y[0].lotId,y[0].issueKey]:[]}];return{tool:e,ok:!0,executedAt:i,reasoningTrace:L,payload:{plantOrProjectKey:f,totalAudited:y.length,lots:y}}}let l=String(t.lotOrIssueKey??"LOT-MED-409"),n=D(a.lots,l),o=String(t.verdict??"HOLD_QUARANTINE"),v=String(t.signerId??"").trim(),I=String(t.signerName??"").trim(),R=String(t.rationale??"").trim();if(!v||!I||!R)return{tool:e,ok:!1,executedAt:i,error:"signerId, signerName, and rationale are required for 21 CFR Part 11 attestation.",reasoningTrace:[{step:1,phase:"Validate Attestation Inputs",summary:"Rejected e-sign request because signerId, signerName, or rationale was blank.",citations:[n.lotId]}],payload:null};if(o==="LOT_APPROVED"&&v===n.deviationOwner.accountId)return{tool:e,ok:!1,executedAt:i,error:`21 CFR SoD Violation: ${I} (${v}) is the deviation owner on ${n.issueKey} and cannot sign LOT_APPROVED.`,reasoningTrace:[{step:1,phase:"Resolve Target Lot",summary:`Loaded ${n.lotId} (${n.issueKey}) owned by ${n.deviationOwner.displayName}.`,citations:[n.lotId,n.issueKey]},{step:2,phase:"Teamwork Graph SoD Guard",summary:`Blocked self-approval attempt by ${v} matching deviationOwner.`,citations:[`graph:user:${v}`,`graph:team:${n.deviationOwner.teamId}`]},{step:3,phase:"Abort Ledger Append",summary:"No entry appended to the 21 CFR Part 11 hash chain.",citations:["SOD_BLOCKED"]},{step:4,phase:"Recommend Independent Approver",summary:`Route attestation to ${n.candidateApprovers.map(f=>f.displayName).join(" or ")}.`,citations:n.candidateApprovers.map(f=>f.accountId)},{step:5,phase:"Return Denial",summary:"Returned compliance denial per FDA 21 CFR 211.22 / ISO 13485 \xA78.2.4.",citations:["21CFR_211.22"]}],payload:null};let u=a.ledgers[n.lotId]??[],c=oe(u,{timestamp:i,lotId:n.lotId,issueKey:n.issueKey,verdict:o,signerId:v,signerName:I,signerRole:v===n.deviationOwner.accountId?"Deviation Owner (Hold Only)":"Independent QA Approver",meaning:`21 CFR Part 11 ${o} Attestation`,rationale:R});a.ledgers[n.lotId]=c;let A=x(c),r=c[c.length-1],E=[{step:1,phase:"Resolve Target Lot & Prior Chain",summary:`Loaded ${n.lotId} (${n.issueKey}) with ${u.length} existing ledger record(s).`,citations:[n.lotId,n.issueKey]},{step:2,phase:"Enforce Dual-Signatory Separation-of-Duties",summary:`Verified signer ${I} (${v}) satisfies SoD rules for ${o}.`,citations:[`graph:user:${v}`,`owner:${n.deviationOwner.accountId}`]},{step:3,phase:"Compute FIPS 180-4 SHA-256 Digest",summary:`Chained sequence #${r.sequence} onto prevHash ${r.prevHash.slice(0,12)}...`,citations:[r.entryHash]},{step:4,phase:"Verify Full Hash Chain Integrity",summary:`Verified ${A.checkedCount} entries: valid=${A.valid}.`,citations:[A.headHash]},{step:5,phase:"Persist 21 CFR Part 11 Attestation",summary:`Recorded ${o} attestation for ${n.lotId} at ${i}.`,citations:[r.entryHash.slice(0,16),o]}];return{tool:e,ok:!0,executedAt:i,reasoningTrace:E,payload:{entry:r,verification:A,ledgerLength:c.length}}}function qe(e){return{...e,standards:[...e.standards],deviationOwner:{...e.deviationOwner},qaApprover:e.qaApprover?{...e.qaApprover}:null,candidateApprovers:e.candidateApprovers.map(t=>({...t})),capas:e.capas.map(t=>({...t})),sops:e.sops.map(t=>({...t})),supplierLots:e.supplierLots.map(t=>({...t})),cleanroom:{...e.cleanroom},lineageNodes:e.lineageNodes.map(t=>({...t})),lineageEdges:e.lineageEdges.map(t=>({...t})),initialLedgerSeed:e.initialLedgerSeed.map(t=>({...t}))}}function Qe(e,t){let a=new Map;for(let o of e.lineageEdges)a.has(o.from)||a.set(o.from,[]),a.get(o.from).push(o.to);let i=new Set([t]),l=[t],n=0;for(;n<l.length;){let o=l[n++];for(let v of a.get(o)??[])i.has(v)||(i.add(v),l.push(v))}return i}function $e(e,t,a=[]){let i=M(e,a),l=N(e,4),n=qe(e),o=new Set(t.resolvedCapaIds),v=new Set(t.quarantinedSupplierLotIds),I=new Set(t.verifiedSopIds);for(let r of n.capas)o.has(r.id)&&(r.state="CLOSED",r.slaHoursRemaining=Math.max(r.slaHoursRemaining,24));for(let r of n.supplierLots)if(v.has(r.id)){r.quarantineState="QUARANTINED",r.coaVerified=!0;let E=Qe(n,r.id);for(let f of n.lineageNodes)E.has(f.id)&&f.status==="EXPOSED_SHIPPED"&&(f.status="QUARANTINED",f.criticalRecallRisk=!1)}for(let r of n.sops)I.has(r.id)&&(r.approved=!0,r.revision=r.expectedRevision,r.ebrLinked=!0);if(t.reassignedQaApproverId){let r=n.candidateApprovers.find(E=>E.accountId===t.reassignedQaApproverId);r&&(n.qaApprover={...r})}t.clearCleanroomExcursion&&(n.cleanroom.particulatePass=!0,n.cleanroom.microbialPass=!0,n.cleanroom.calibrationValid=!0,n.cleanroom.calibrationHoursToExpiry=Math.max(n.cleanroom.calibrationHoursToExpiry,720),n.cleanroom.excursionNotes=null),!n.lineageNodes.some(r=>r.tier==="SHIPMENT"&&r.status==="EXPOSED_SHIPPED")&&v.size>0&&(n.activeRecallFlag=!1);let u=M(n,a),c=N(n,4),A=Math.max(0,l.uncontainedShippedUnits-c.uncontainedShippedUnits);return{lotId:e.lotId,baseline:i,simulated:u,baselineLineage:l,simulatedLineage:c,scoreDelta:u.score-i.score,containmentDeltaPct:c.containmentPct-l.containmentPct,exposedUnitsCleared:A,sodResolved:!i.sodCheck.compliant&&u.sodCheck.compliant,verdictTransition:i.verdict===u.verdict?i.verdict:`${i.verdict} -> ${u.verdict}`}}function Ke(){return Pe.map(e=>({...e,standards:[...e.standards],deviationOwner:{...e.deviationOwner},qaApprover:e.qaApprover?{...e.qaApprover}:null,candidateApprovers:e.candidateApprovers.map(t=>({...t})),capas:e.capas.map(t=>({...t})),sops:e.sops.map(t=>({...t})),supplierLots:e.supplierLots.map(t=>({...t})),cleanroom:{...e.cleanroom},lineageNodes:e.lineageNodes.map(t=>({...t})),lineageEdges:e.lineageEdges.map(t=>({...t})),initialLedgerSeed:e.initialLedgerSeed.map(t=>({...t}))}))}var pe=class{constructor(){se(this,"lots",Ke());se(this,"ledgers",Ce(this.lots))}getWorkspaceState(t){let a=D(this.lots,t??"LOT-MED-409"),i={},l={},n={};for(let o of this.lots){let v=this.ledgers[o.lotId]??[];i[o.lotId]=M(o,v),l[o.lotId]=N(o,4),n[o.lotId]=x(v)}return{mode:"standalone-demo",activeLotId:a.lotId,activeIssueKey:null,activeProjectKey:null,lots:this.lots,evaluations:i,lineages:l,ledgers:this.ledgers,ledgerVerifications:n}}},de=null;function je(){let e=globalThis;return!!(e.__bridge&&e.__bridge.callBridge)}async function Te(){return de||(de=import("./out-FIMHHOLS.js")),de}var k=new pe,_=null;async function W(){if(_!==null)return _;try{if(!je())return _=!1,!1;let e=await Te(),t=await Promise.race([e.view.getContext(),new Promise(a=>setTimeout(()=>a(null),650))]);_=!!(t&&typeof t=="object")}catch{_=!1}return _}async function G(e,t){let i=await(await Te()).invoke(e,t);return i&&typeof i=="object"&&"body"in i?i.body:i}async function Z(e){if(await W())try{return await G("getWorkspaceState",{lotOrIssueKey:e})}catch{}return k.getWorkspaceState(e)}async function ue(e,t){if(await W())try{return await G("simulateWhatIf",{lotOrIssueKey:e,simulation:t})}catch{}let i=D(k.lots,e),l=k.ledgers[i.lotId]??[];return $e(i,t,l)}async function ee(e,t){if(await W())try{return await G("runMcpTool",{tool:e,args:t})}catch{}return ce(e,t,{lots:k.lots,ledgers:k.ledgers,nowIso:new Date().toISOString()})}async function xe(e){if(await W())try{return await G("recordSignoff",e)}catch{}let a=D(k.lots,e.lotOrIssueKey),i=ce("record-qa-esign-attestation",{lotOrIssueKey:a.lotId,verdict:e.verdict,signerId:e.signerId,signerName:e.signerName,rationale:e.rationale},{lots:k.lots,ledgers:k.ledgers,nowIso:new Date().toISOString()}),l=k.ledgers[a.lotId]??[];return{ok:i.ok,error:i.error,ledger:l,verification:x(l)}}async function me(e){if(await W())try{return await G("exportQualityPacket",{lotOrIssueKey:e})}catch{}let a=D(k.lots,e),i=k.ledgers[a.lotId]??[],l=M(a,i),n=N(a,4);return{lotId:a.lotId,markdown:be(l,n,i),adf:Re(l,n,i)}}function te(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5L4.5 5.5V11.8C4.5 16.4 7.7 20.5 12 21.8C16.3 20.5 19.5 16.4 19.5 11.8V5.5L12 2.5Z"/><path d="M9 12.2L11.2 14.4L15.4 9.8"/></svg>'}function ge(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5V15.5"/><path d="M18 10.5C18 14 14 15 8.5 15"/></svg>'}function ve(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12H7L10 5L14 19L17 12H21"/></svg>'}function Ne(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19C3.5 15.8 6 14 9 14C12 14 14.5 15.8 14.5 19"/><path d="M15.5 11.5L17.5 13.5L21 9.5"/></svg>'}function ke(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9L10 12L7 15"/><path d="M12 15H17"/></svg>'}function Oe(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7C5.9 3 5 3.9 5 5V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V8L14 3Z"/><path d="M14 3V8H19"/><path d="M9 13H15"/><path d="M9 17H13"/></svg>'}function we(){return'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7H20"/><path d="M4 17H20"/><circle cx="9" cy="7" r="2.2" fill="#FFFFFF"/><circle cx="15" cy="17" r="2.2" fill="#FFFFFF"/></svg>'}function z(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function We(e){return e==="EXPOSED_SHIPPED"?{stroke:"#DC2626",fill:"#FEF2F2",dot:"#DC2626"}:e==="QUARANTINED"||e==="CONTAINED"?{stroke:"#D97706",fill:"#FFFBEB",dot:"#D97706"}:{stroke:"#0D9488",fill:"#F0FDFA",dot:"#0D9488"}}var De=[{tier:"SUPPLIER_LOT",label:"Tier 1 \xB7 Supplier lot",x:18},{tier:"SUB_ASSEMBLY",label:"Tier 2 \xB7 Sub-assembly",x:248},{tier:"FINISHED_LOT",label:"Tier 3 \xB7 Finished lot",x:478},{tier:"SHIPMENT",label:"Tier 4 \xB7 Shipments",x:708}];function Me(e,t){let o=new Map;for(let u of De){let c=e.nodesByTier[u.tier]??[],A=c.length*76+Math.max(0,c.length-1)*18,r=Math.max(54,Math.round((368-A)/2)+26);c.forEach((E,f)=>{o.set(E.id,{x:u.x,y:r+f*94,w:194,h:76,node:E})})}let v=De.map(u=>`
    <text x="${u.x+4}" y="26" font-size="12" font-weight="600" fill="#334155" font-family="Segoe UI, sans-serif">${z(u.label)}</text>
    <line x1="${u.x}" y1="36" x2="${u.x+194}" y2="36" stroke="#CBD5E1" stroke-width="1" />
  `).join(""),I=e.edges.map(u=>{let c=o.get(u.from),A=o.get(u.to);if(!c||!A)return"";let r=c.x+c.w,E=c.y+c.h/2,f=A.x,h=A.y+A.h/2,y=r+Math.round((f-r)*.45),m=f-Math.round((f-r)*.45),P=A.node.status==="EXPOSED_SHIPPED"?"#DC2626":A.node.status==="QUARANTINED"||A.node.status==="CONTAINED"?"#D97706":"#0D9488";return`<path d="M ${r} ${E} C ${y} ${E}, ${m} ${h}, ${f} ${h}" fill="none" stroke="${P}" stroke-width="1.75" stroke-opacity="0.75" />`}).join(""),R=Array.from(o.values()).map(u=>{let c=We(u.node.status),A=u.node.id===t,r=A?2.2:1.25,E=A?"#0B4F6C":c.stroke,f=u.node.label.length>26?`${u.node.label.slice(0,25)}...`:u.node.label,h=u.node.facilityOrPartner.length>24?`${u.node.facilityOrPartner.slice(0,23)}...`:u.node.facilityOrPartner;return`
      <g class="lineage-node-rect" data-node-id="${z(u.node.id)}" role="button" tabindex="0">
        <rect x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" rx="8" ry="8" fill="${c.fill}" stroke="${E}" stroke-width="${r}" />
        <circle cx="${u.x+14}" cy="${u.y+18}" r="4.5" fill="${c.dot}" />
        <text x="${u.x+24}" y="${u.y+22}" font-size="11.5" font-weight="600" fill="#0F172A" font-family="Consolas, monospace">${z(u.node.id)}</text>
        <text x="${u.x+12}" y="${u.y+40}" font-size="11.5" font-weight="500" fill="#0F172A" font-family="Segoe UI, sans-serif">${z(f)}</text>
        <text x="${u.x+12}" y="${u.y+58}" font-size="11" fill="#475569" font-family="Segoe UI, sans-serif">${z(h)} \xB7 ${u.node.unitCount.toLocaleString()} u</text>
      </g>
    `}).join("");return`<svg xmlns="http://www.w3.org/2000/svg" width="920" height="400" viewBox="0 0 920 400" role="img" aria-label="4-tier manufacturing recall lineage graph">
    <rect x="0" y="0" width="920" height="400" fill="#FAFBFD" />
    ${v}
    ${I}
    ${R}
  </svg>`}var s={workspace:null,activeTab:"release",activeLotId:"LOT-MED-409",simInput:{resolvedCapaIds:[],quarantinedSupplierLotIds:[],verifiedSopIds:[],reassignedQaApproverId:void 0,clearCleanroomExcursion:!1},simResult:null,lineageMaxTier:4,selectedLineageNodeId:null,plantFilter:"ALL",plantSearch:"",selectedMcpTool:"evaluate-lot-release",mcpResult:null,tamperedLedgerPreview:null,signoffMessage:null,exportPreview:null,signoffForm:{verdict:"HOLD_QUARANTINE",signerId:"acc-pvasquez-02",rationale:"Verified quarantine boundary and independent QA review.",postJiraComment:!1}};function d(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function ae(e){return e==="LOT_APPROVED"?"verdict-approved":e==="RECALL_ESCALATE"?"verdict-recall":"verdict-hold"}function Ge(e){return e==="LOT_APPROVED"?"dot-approved":e==="RECALL_ESCALATE"?"dot-recall":"dot-hold"}function J(){return s.workspace?s.workspace.lots.find(e=>e.lotId===s.activeLotId)??s.workspace.lots[0]??null:null}function fe(e){s.simInput={resolvedCapaIds:[],quarantinedSupplierLotIds:[],verifiedSopIds:[],reassignedQaApproverId:void 0,clearCleanroomExcursion:!1},s.simResult=null,s.tamperedLedgerPreview=null,s.signoffMessage=null,s.exportPreview=null,s.selectedLineageNodeId=e.lineageNodes[0]?.id??null,s.signoffForm.signerId=e.candidateApprovers[0]?.accountId??e.deviationOwner.accountId}async function B(){let e=J();e&&(s.simResult=await ue(e.lotId,s.simInput),$())}async function He(e){s.activeLotId=e;let t=J();t&&fe(t),await B();let a=await ee(s.selectedMcpTool,he(s.selectedMcpTool));s.mcpResult=a,$()}function he(e){let t=J(),a=t?.lotId??"LOT-MED-409";if(e==="evaluate-lot-release")return{lotOrIssueKey:a};if(e==="trace-supplier-lot-impact")return{lotOrIssueKey:a,maxTier:s.lineageMaxTier};if(e==="audit-plant-deviations")return{plantOrProjectKey:s.plantFilter==="ALL"?"CAPA":s.plantFilter,maxRecords:10};let i=t?.candidateApprovers[0];return{lotOrIssueKey:a,verdict:"HOLD_QUARANTINE",signerId:i?.accountId??"acc-pvasquez-02",signerName:i?.displayName??"Priya Vasquez, CQA",rationale:"Rovo MCP console pre-release inspection hold."}}function ze(e,t){let a=s.simResult,i=a?a.simulated:t,l=a?a.scoreDelta:0,n=a?a.containmentDeltaPct:0,o=a?a.exposedUnitsCleared:0,v=i.sodCheck,I=e.capas.filter(r=>r.state!=="CLOSED"),R=e.supplierLots.filter(r=>r.quarantineState!=="RELEASED"||!r.coaVerified),u=e.sops.filter(r=>!r.approved||r.revision!==r.expectedRevision||!r.ebrLinked),c=!e.cleanroom.particulatePass||!e.cleanroom.microbialPass||!e.cleanroom.calibrationValid||!!e.cleanroom.excursionNotes,A=i.gates.map(r=>{let E=Math.round(r.score/r.weight*100),f=r.status==="PASS"?"fill-pass":r.status==="WARN"?"fill-warn":"fill-fail";return`
      <div class="gate-item">
        <div class="gate-row-top">
          <div class="gate-name">
            <span class="status-dot ${r.status==="PASS"?"dot-pass":r.status==="WARN"?"dot-warn":"dot-fail"}"></span>
            <span>${d(r.name)}</span>
          </div>
          <div class="gate-score mono tabular">${r.score} / ${r.weight} pts</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${f}" style="width: ${E}%"></div>
        </div>
        <ul class="gate-findings">
          ${r.findings.map(y=>`<li>${d(y)}</li>`).join("")}
        </ul>
        <div class="citation-row">
          ${r.citations.map(y=>`<span class="cite-chip">${d(y)}</span>`).join("")}
        </div>
      </div>`}).join("");return`
    <section class="summary-strip">
      <div class="stat-card">
        <div class="stat-label">Active manufacturing lot</div>
        <div class="stat-value" style="font-size: 16px">${d(e.productName)}</div>
        <div class="stat-sub">${d(e.lotId)} \xB7 Jira ${d(e.issueKey)} \xB7 ${d(e.plantName)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Release score</div>
        <div class="stat-value tabular">${i.score}<span style="font-size: 14px; color: #64748B; font-weight: 400"> / 100</span></div>
        <div class="stat-sub tabular">${l>0?`+${l} simulated delta`:"Baseline gate evaluation"}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Batch size &amp; standards</div>
        <div class="stat-value tabular">${e.batchSizeUnits.toLocaleString()} u</div>
        <div class="stat-sub">${e.standards.map(r=>r.replace(/_/g," ")).join(" \xB7 ")}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Regulatory verdict</div>
        <div><span class="verdict-pill ${ae(i.verdict)}"><span class="status-dot ${Ge(i.verdict)}"></span>${d(i.verdict)}</span></div>
        <div class="stat-sub">${i.blockers.length} active compliance blocker(s)</div>
      </div>
    </section>

    <section class="two-col-main">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${te()} 6-Gate Lot Release Breakdown</h2>
          <span class="card-meta mono">Deterministic 100-pt rubric</span>
        </div>

        <div class="sod-banner ${v.compliant?"sod-ok":"sod-bad"}">
          <div class="sod-title">
            ${Ne()}
            <span>Teamwork Graph Dual-Signatory Separation-of-Duties: ${v.compliant?"Compliant":"Conflict detected"}</span>
          </div>
          <div class="sod-detail">
            Deviation owner: <strong>${d(v.deviationOwnerName)}</strong> (<span class="mono">${d(v.deviationOwnerId)}</span>) \xB7
            QA approver: <strong>${d(v.qaApproverName??"Unassigned")}</strong>
            ${v.conflictReason?`\u2014 ${d(v.conflictReason)}`:""}
          </div>
        </div>

        <div class="gate-list">${A}</div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${we()} CAPA &amp; Quarantine What-If Simulator</h2>
          <button type="button" class="btn" id="btn-reset-sim">Reset</button>
        </div>

        <div class="sim-delta-grid">
          <div class="delta-box">
            <div class="delta-label">Score shift</div>
            <div class="delta-val tabular ${l>0?"delta-pos":""}">${l>=0?`+${l}`:l} pts</div>
          </div>
          <div class="delta-box">
            <div class="delta-label">Containment</div>
            <div class="delta-val tabular ${n>0?"delta-pos":""}">${n>=0?`+${n}`:n}%</div>
          </div>
          <div class="delta-box">
            <div class="delta-label">Units cleared</div>
            <div class="delta-val tabular ${o>0?"delta-pos":""}">${o.toLocaleString()}</div>
          </div>
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Remediate open CAPAs</h3>
          ${I.length===0?'<div class="card-meta">No open CAPAs remaining on this lot.</div>':I.map(r=>`
                <label class="sim-check-row">
                  <input type="checkbox" class="sim-capa-cb" data-capa-id="${d(r.id)}" ${s.simInput.resolvedCapaIds.includes(r.id)?"checked":""} />
                  <div class="sim-check-main">
                    <div class="sim-check-title">${d(r.id)} \xB7 ${d(r.title)}</div>
                    <div class="sim-check-meta">${d(r.severity)} \xB7 ${r.slaHoursRemaining}h SLA remaining</div>
                  </div>
                </label>`).join("")}
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Quarantine &amp; verify supplier lots</h3>
          ${R.length===0?'<div class="card-meta">All supplier lots verified and cleared.</div>':R.map(r=>`
                <label class="sim-check-row">
                  <input type="checkbox" class="sim-sup-cb" data-sup-id="${d(r.id)}" ${s.simInput.quarantinedSupplierLotIds.includes(r.id)?"checked":""} />
                  <div class="sim-check-main">
                    <div class="sim-check-title">${d(r.id)} \xB7 ${d(r.materialName)}</div>
                    <div class="sim-check-meta">${d(r.quarantineState)} \xB7 ${r.affectedUnits.toLocaleString()} units</div>
                  </div>
                </label>`).join("")}
        </div>

        <div class="sim-section">
          <h3 class="sim-section-title">Confluence SOP &amp; cleanroom evidence</h3>
          ${u.map(r=>`
              <label class="sim-check-row">
                <input type="checkbox" class="sim-sop-cb" data-sop-id="${d(r.id)}" ${s.simInput.verifiedSopIds.includes(r.id)?"checked":""} />
                <div class="sim-check-main">
                  <div class="sim-check-title">Approve &amp; link ${d(r.id)} (${d(r.expectedRevision)})</div>
                  <div class="sim-check-meta">Confluence ${d(r.confluencePageId)}</div>
                </div>
              </label>`).join("")}
          ${c?`
              <label class="sim-check-row">
                <input type="checkbox" id="sim-cleanroom-cb" ${s.simInput.clearCleanroomExcursion?"checked":""} />
                <div class="sim-check-main">
                  <div class="sim-check-title">Clear cleanroom excursion &amp; renew metrology calibration</div>
                  <div class="sim-check-meta">${d(e.cleanroom.isoClass)}</div>
                </div>
              </label>`:""}
          ${!t.sodCheck.compliant&&e.candidateApprovers.length>0?`
              <label class="sim-check-row">
                <input type="checkbox" id="sim-sod-cb" data-approver-id="${d(e.candidateApprovers[0].accountId)}" ${s.simInput.reassignedQaApproverId?"checked":""} />
                <div class="sim-check-main">
                  <div class="sim-check-title">Assign independent QA approver: ${d(e.candidateApprovers[0].displayName)}</div>
                  <div class="sim-check-meta">Resolves Teamwork Graph Separation-of-Duties conflict</div>
                </div>
              </label>`:""}
        </div>
      </div>
    </section>
  `}function Je(e){let t=N(e,s.lineageMaxTier),a=t.nodes.find(n=>n.id===s.selectedLineageNodeId)??t.nodes[0]??null,i=a?t.edges.filter(n=>n.to===a.id):[],l=a?t.edges.filter(n=>n.from===a.id):[];return`
    <section class="summary-strip">
      <div class="stat-card">
        <div class="stat-label">Total exposed units</div>
        <div class="stat-value tabular">${t.totalExposedUnits.toLocaleString()}</div>
        <div class="stat-sub">Finished &amp; shipped recall scope</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Quarantined units</div>
        <div class="stat-value tabular">${t.quarantinedUnits.toLocaleString()}</div>
        <div class="stat-sub">Held in cage / isolated</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Uncontained shipped</div>
        <div class="stat-value tabular" style="color: ${t.uncontainedShippedUnits>0?"#DC2626":"#0D9488"}">${t.uncontainedShippedUnits.toLocaleString()}</div>
        <div class="stat-sub">${t.criticalShipmentsAffected} critical clinic shipment(s)</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Containment &amp; recall SLA</div>
        <div class="stat-value tabular">${t.containmentPct}%</div>
        <div class="stat-sub mono">${d(t.recallSlaTier)} \xB7 Cycle-safe BFS</div>
      </div>
    </section>

    <section class="lineage-layout">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${ge()} 4-Tier Supplier-to-Hospital Recall Lineage</h2>
          <div class="flex-row-gap">
            <label for="tier-depth-select" class="lot-select-label">Max tier</label>
            <select id="tier-depth-select" class="select-input">
              <option value="1" ${s.lineageMaxTier===1?"selected":""}>Tier 1 (Supplier)</option>
              <option value="2" ${s.lineageMaxTier===2?"selected":""}>Tier 2 (Sub-Assembly)</option>
              <option value="3" ${s.lineageMaxTier===3?"selected":""}>Tier 3 (Finished Lot)</option>
              <option value="4" ${s.lineageMaxTier===4?"selected":""}>Tier 4 (All Shipments)</option>
            </select>
          </div>
        </div>
        <div class="svg-frame">
          ${Me(t,a?.id??null)}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Node inspector</h2>
          <span class="card-meta mono">${a?d(a.id):"None"}</span>
        </div>
        ${a?`
            <div class="stack-gap" style="gap: 10px">
              <div>
                <div class="stat-label">Tier ${a.tierNumber} \xB7 ${d(a.tier.replace(/_/g," "))}</div>
                <div style="font-weight: 600; font-size: 15px">${d(a.label)}</div>
              </div>
              <div class="delta-box">
                <div class="delta-label">Partner / location</div>
                <div style="font-weight: 500">${d(a.facilityOrPartner)}</div>
              </div>
              <div class="delta-box">
                <div class="delta-label">Unit quantity &amp; status</div>
                <div class="mono" style="font-weight: 600">${a.unitCount.toLocaleString()} units \xB7 ${d(a.status)}</div>
              </div>
              <div>
                <div class="sim-section-title">Upstream links (${i.length})</div>
                ${i.length===0?'<div class="card-meta">Root supplier lot node</div>':i.map(n=>`<div class="cite-chip" style="margin-bottom: 4px">${d(n.from)} --${d(n.relation)}--> ${d(n.to)}</div>`).join("")}
              </div>
              <div>
                <div class="sim-section-title">Downstream links (${l.length})</div>
                ${l.length===0?'<div class="card-meta">Terminal shipment destination</div>':l.map(n=>`<div class="cite-chip" style="margin-bottom: 4px">${d(n.from)} --${d(n.relation)}--> ${d(n.to)}</div>`).join("")}
              </div>
            </div>
          `:'<div class="card-meta">Click any node in the schematic to inspect lineage edges.</div>'}
      </div>
    </section>
  `}function Xe(e,t,a){let i=le(e.lots,e.ledgers,s.plantFilter),l=s.plantSearch.trim().toLowerCase(),n=l?i.filter(c=>c.lotId.toLowerCase().includes(l)||c.issueKey.toLowerCase().includes(l)||c.productName.toLowerCase().includes(l)||c.plantId.toLowerCase().includes(l)):i,o=e.ledgers[t.lotId]??[],v=s.tamperedLedgerPreview??o,I=x(v),R=["evaluate-lot-release","trace-supplier-lot-impact","audit-plant-deviations","record-qa-esign-attestation"],u=[...t.candidateApprovers,{accountId:t.deviationOwner.accountId,displayName:`${t.deviationOwner.displayName} (Deviation Owner \u2014 SoD test)`,role:"DEVIATION_OWNER",teamName:t.deviationOwner.teamName,teamId:t.deviationOwner.teamId}];return`
    <div class="stack-gap">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${ve()} Plant Quality &amp; Deviation Radar</h2>
          <div class="flex-row-gap">
            <select id="plant-filter-select" class="select-input">
              <option value="ALL" ${s.plantFilter==="ALL"?"selected":""}>All plants</option>
              <option value="MED-PLANT-01" ${s.plantFilter==="MED-PLANT-01"?"selected":""}>MED-PLANT-01</option>
              <option value="PHM-COLD-02" ${s.plantFilter==="PHM-COLD-02"?"selected":""}>PHM-COLD-02</option>
              <option value="AUTO-PWR-03" ${s.plantFilter==="AUTO-PWR-03"?"selected":""}>AUTO-PWR-03</option>
            </select>
            <input id="plant-search-input" type="text" class="text-input" placeholder="Search lot, Jira key, product" value="${d(s.plantSearch)}" />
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
              ${n.map(c=>`
                <tr class="${c.lotId===t.lotId?"row-selected":""}" data-select-lot="${d(c.lotId)}">
                  <td class="mono">${d(c.lotId)}</td>
                  <td class="mono">${d(c.issueKey)}</td>
                  <td class="mono">${d(c.plantId)}</td>
                  <td>${d(c.productName)}</td>
                  <td class="mono tabular">${c.score}/100</td>
                  <td><span class="verdict-pill ${ae(c.verdict)}">${d(c.verdict)}</span></td>
                  <td class="mono tabular">${c.uncontainedShippedUnits.toLocaleString()} u (${c.containmentPct}%)</td>
                  <td>${c.sodCompliant?"Pass":"Conflict"}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="mcp-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${ke()} Rovo &amp; Atlassian MCP Workbench</h2>
            <span class="card-meta mono">4 Forge action tools</span>
          </div>
          <div class="flex-row-gap" style="margin-bottom: 12px">
            <select id="mcp-tool-select" class="select-input" style="flex: 1">
              ${R.map(c=>`<option value="${c}" ${s.selectedMcpTool===c?"selected":""}>${c}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-primary" id="btn-run-mcp">Execute tool</button>
          </div>
          ${s.mcpResult?`
            <div class="trace-list" style="margin-bottom: 12px">
              ${s.mcpResult.reasoningTrace.map(c=>`
                <div class="trace-step">
                  <div class="trace-step-head">
                    <span>Step ${c.step} \xB7 ${d(c.phase)}</span>
                    <span class="mono">${c.citations.slice(0,2).map(d).join(", ")}</span>
                  </div>
                  <div style="font-size: 12px; color: #334155">${d(c.summary)}</div>
                </div>`).join("")}
            </div>
            <pre class="code-pre">${d(JSON.stringify(s.mcpResult.payload,null,2))}</pre>
          `:'<div class="card-meta">Select a tool and run it to inspect the 5-step grounded regulatory trace.</div>'}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${Oe()} 21 CFR Part 11 SHA-256 Audit Ledger</h2>
            <div class="flex-row-gap">
              <button type="button" class="btn" id="btn-export-md">Export Markdown</button>
              <button type="button" class="btn" id="btn-export-adf">Export Jira ADF</button>
              ${s.tamperedLedgerPreview?'<button type="button" class="btn btn-primary" id="btn-restore-ledger">Restore verified chain</button>':'<button type="button" class="btn btn-danger" id="btn-tamper-drill">Tamper verification drill</button>'}
            </div>
          </div>

          <div class="alert-banner ${I.valid?"alert-ok":"alert-err"}">
            ${I.valid?`Hash chain verified across ${I.checkedCount} entry(s). Head SHA-256: <span class="mono">${d(I.headHash.slice(0,24))}...</span>`:`Integrity alert: ${d(I.failureReason??"Hash mismatch")} \u2014 Expected <span class="mono">${d(I.expectedHash?.slice(0,14)??"")}</span>, actual <span class="mono">${d(I.actualHash?.slice(0,14)??"")}</span>`}
          </div>

          ${s.signoffMessage?`<div class="alert-banner ${s.signoffMessage.ok?"alert-ok":"alert-err"}">${d(s.signoffMessage.text)}</div>`:""}

          <form id="esign-form" class="ledger-form">
            <div>
              <label class="lot-select-label" for="esign-signer">Signatory</label>
              <select id="esign-signer" class="select-input" style="width: 100%; margin-top: 4px">
                ${u.map(c=>`<option value="${d(c.accountId)}" ${s.signoffForm.signerId===c.accountId?"selected":""}>${d(c.displayName)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="lot-select-label" for="esign-verdict">Verdict</label>
              <select id="esign-verdict" class="select-input" style="width: 100%; margin-top: 4px">
                <option value="HOLD_QUARANTINE" ${s.signoffForm.verdict==="HOLD_QUARANTINE"?"selected":""}>HOLD_QUARANTINE</option>
                <option value="LOT_APPROVED" ${s.signoffForm.verdict==="LOT_APPROVED"?"selected":""}>LOT_APPROVED</option>
                <option value="RECALL_ESCALATE" ${s.signoffForm.verdict==="RECALL_ESCALATE"?"selected":""}>RECALL_ESCALATE</option>
              </select>
            </div>
            <div style="display: flex; align-items: flex-end">
              <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer">
                <input type="checkbox" id="esign-jira-cb" ${s.signoffForm.postJiraComment?"checked":""} />
                Post ADF comment to ${d(a.issueKey)}
              </label>
            </div>
            <div class="ledger-form-full flex-row-gap">
              <input id="esign-rationale" type="text" class="text-input" style="flex: 1" value="${d(s.signoffForm.rationale)}" placeholder="21 CFR Part 11 attestation rationale" />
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
                ${v.map(c=>`
                  <tr>
                    <td class="mono tabular">${c.sequence}</td>
                    <td>${d(c.signerName)}</td>
                    <td><span class="verdict-pill ${ae(c.verdict)}">${d(c.verdict)}</span></td>
                    <td>${d(c.rationale)}</td>
                    <td class="mono">${d(c.entryHash.slice(0,16))}...</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>

          ${s.exportPreview?`
            <div>
              <div class="card-header" style="margin-bottom: 6px">
                <span class="sim-section-title" style="margin: 0">${s.exportPreview.kind==="markdown"?"Exported Quality Dossier (Markdown)":"Exported Jira ADF v1 Packet (JSON)"}</span>
                <button type="button" class="btn" id="btn-close-export">Close</button>
              </div>
              <pre class="code-pre">${d(s.exportPreview.content)}</pre>
            </div>`:""}
        </div>
      </section>
    </div>
  `}function $(){let e=document.getElementById("app");if(!e||!s.workspace)return;let t=s.workspace,a=J();if(!a)return;let i=t.evaluations[a.lotId],l=s.simResult?s.simResult.simulated:i;e.innerHTML=`
    <header class="top-header">
      <div class="brand-group">
        <div class="brand-mark">${te()}</div>
        <div class="brand-titles">
          <div class="brand-name">BatchShield QA</div>
          <div class="brand-sub">Regulated lot release, 4-tier recall lineage &amp; 21 CFR Part 11 console</div>
        </div>
      </div>

      <div class="header-controls">
        <div class="lot-select-wrap">
          <label class="lot-select-label" for="header-lot-select">Lot fixture</label>
          <select id="header-lot-select" class="select-input">
            ${t.lots.map(n=>`<option value="${d(n.lotId)}" ${n.lotId===a.lotId?"selected":""}>${d(n.lotId)} \xB7 ${d(n.productName.split("(")[0].trim())}</option>`).join("")}
          </select>
        </div>

        <div class="score-pill tabular">
          <span>Score ${l.score}/100</span>
          <span class="verdict-pill ${ae(l.verdict)}">${d(l.verdict)}</span>
        </div>

        <div class="mode-badge">
          <span class="status-dot ${t.mode==="forge-live"?"dot-pass":"dot-warn"}"></span>
          <span>${t.mode==="forge-live"?"Jira Forge Live":"Standalone Engine"}</span>
        </div>
      </div>
    </header>

    <nav class="nav-bar" aria-label="Primary views">
      <div class="nav-tabs" role="tablist">
        <button type="button" class="nav-tab ${s.activeTab==="release"?"active":""}" data-tab="release">
          ${te()} Lot Release &amp; What-If
        </button>
        <button type="button" class="nav-tab ${s.activeTab==="lineage"?"active":""}" data-tab="lineage">
          ${ge()} Recall Lineage Graph
        </button>
        <button type="button" class="nav-tab ${s.activeTab==="radar"?"active":""}" data-tab="radar">
          ${ve()} Plant Radar, MCP &amp; 21 CFR Ledger
        </button>
      </div>
      <div class="card-meta mono">Jira ${d(a.issueKey)} \xB7 ${d(a.plantId)}</div>
    </nav>

    <main>
      ${s.activeTab==="release"?ze(a,i):s.activeTab==="lineage"?Je(a):Xe(t,a,i)}
    </main>
  `,Ye(a)}function Ye(e){document.getElementById("header-lot-select")?.addEventListener("change",t=>{let a=t.target.value;He(a)}),document.querySelectorAll("[data-tab]").forEach(t=>{t.addEventListener("click",()=>{s.activeTab=t.dataset.tab,$()})}),document.getElementById("btn-reset-sim")?.addEventListener("click",()=>{fe(e),B()}),document.querySelectorAll(".sim-capa-cb").forEach(t=>{t.addEventListener("change",()=>{let a=t.dataset.capaId,i=new Set(s.simInput.resolvedCapaIds);t.checked?i.add(a):i.delete(a),s.simInput.resolvedCapaIds=[...i],B()})}),document.querySelectorAll(".sim-sup-cb").forEach(t=>{t.addEventListener("change",()=>{let a=t.dataset.supId,i=new Set(s.simInput.quarantinedSupplierLotIds);t.checked?i.add(a):i.delete(a),s.simInput.quarantinedSupplierLotIds=[...i],B()})}),document.querySelectorAll(".sim-sop-cb").forEach(t=>{t.addEventListener("change",()=>{let a=t.dataset.sopId,i=new Set(s.simInput.verifiedSopIds);t.checked?i.add(a):i.delete(a),s.simInput.verifiedSopIds=[...i],B()})}),document.getElementById("sim-cleanroom-cb")?.addEventListener("change",t=>{s.simInput.clearCleanroomExcursion=t.target.checked,B()}),document.getElementById("sim-sod-cb")?.addEventListener("change",t=>{let a=t.target;s.simInput.reassignedQaApproverId=a.checked?a.dataset.approverId:void 0,B()}),document.getElementById("tier-depth-select")?.addEventListener("change",t=>{s.lineageMaxTier=Number(t.target.value),$()}),document.querySelectorAll(".lineage-node-rect").forEach(t=>{t.addEventListener("click",()=>{s.selectedLineageNodeId=t.dataset.nodeId??null,$()})}),document.getElementById("plant-filter-select")?.addEventListener("change",t=>{s.plantFilter=t.target.value,$()}),document.getElementById("plant-search-input")?.addEventListener("input",t=>{s.plantSearch=t.target.value,$()}),document.querySelectorAll("[data-select-lot]").forEach(t=>{t.addEventListener("click",()=>{let a=t.dataset.selectLot;a&&He(a)})}),document.getElementById("mcp-tool-select")?.addEventListener("change",t=>{s.selectedMcpTool=t.target.value}),document.getElementById("btn-run-mcp")?.addEventListener("click",async()=>{let t=he(s.selectedMcpTool);s.mcpResult=await ee(s.selectedMcpTool,t),s.selectedMcpTool==="record-qa-esign-attestation"&&s.mcpResult.ok&&(s.workspace=await Z(e.lotId)),$()}),document.getElementById("btn-tamper-drill")?.addEventListener("click",()=>{let t=s.workspace?.ledgers[e.lotId]??[];t.length>0&&(s.tamperedLedgerPreview=Ee(t,0,"TAMPERED RATIONALE: unauthorized post-release edit"),$())}),document.getElementById("btn-restore-ledger")?.addEventListener("click",()=>{s.tamperedLedgerPreview=null,$()}),document.getElementById("btn-export-md")?.addEventListener("click",async()=>{let t=await me(e.lotId);s.exportPreview={kind:"markdown",content:t.markdown},$()}),document.getElementById("btn-export-adf")?.addEventListener("click",async()=>{let t=await me(e.lotId);s.exportPreview={kind:"adf",content:JSON.stringify(t.adf,null,2)},$()}),document.getElementById("btn-close-export")?.addEventListener("click",()=>{s.exportPreview=null,$()}),document.getElementById("esign-signer")?.addEventListener("change",t=>{s.signoffForm.signerId=t.target.value}),document.getElementById("esign-verdict")?.addEventListener("change",t=>{s.signoffForm.verdict=t.target.value}),document.getElementById("esign-jira-cb")?.addEventListener("change",t=>{s.signoffForm.postJiraComment=t.target.checked}),document.getElementById("esign-rationale")?.addEventListener("input",t=>{s.signoffForm.rationale=t.target.value}),document.getElementById("esign-form")?.addEventListener("submit",async t=>{t.preventDefault();let a=s.signoffForm.signerId,l=[...e.candidateApprovers,e.deviationOwner].find(o=>o.accountId===a)??e.deviationOwner,n=await xe({lotOrIssueKey:e.lotId,verdict:s.signoffForm.verdict,signerId:l.accountId,signerName:l.displayName,rationale:s.signoffForm.rationale,postJiraComment:s.signoffForm.postJiraComment});n.ok?(s.tamperedLedgerPreview=null,s.workspace=await Z(e.lotId),s.signoffMessage={ok:!0,text:`Recorded 21 CFR Part 11 ${s.signoffForm.verdict} entry #${n.ledger.length} (SHA-256 verified).`}):s.signoffMessage={ok:!1,text:n.error??"Electronic attestation rejected."},$()})}async function Ze(){let e=await Z();s.workspace=e,s.activeLotId=e.activeLotId;let t=J();t&&(fe(t),s.simResult=await ue(t.lotId,s.simInput),s.mcpResult=await ee(s.selectedMcpTool,he(s.selectedMcpTool))),$()}Ze();
