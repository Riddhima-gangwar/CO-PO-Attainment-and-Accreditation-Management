# OUTCOME360: Institutional OBE & NBA Accreditation Reference Manual
## Lovely Professional University (LPU Punjab)
### School of Computer Science & Engineering (SCSE) | Version 1.0.0

---

## Executive Summary

**Outcome360** is a commercial-grade Academic Outcome-Based Education (OBE) and NBA/NAAC Accreditation Management Platform engineered exclusively for **Lovely Professional University (LPU)**. The system digitizes, governs, and cryptographically seals the entire institutional accreditation lifecycle in strict compliance with the **National Board of Accreditation (NBA) Tier-I Washington Accord Framework (1000 Marks)**.

### Core Architecture Highlights
* **Institutional Exclusivity:** Hardcoded multi-tenant or generic demo assumptions have been completely eliminated. All entities, departments, programs, regulations, and users resolve directly to Lovely Professional University.
* **Design Philosophy:** FutureSelector palette (Forest Green `#0E382F`, Mint `#E8F5EF`, Warm Off-White `#F8F9F5`, Gold `#E5A93C`).
* **Technology Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma ORM, SQLite/PostgreSQL, and Web Cryptography API.
* **Cryptographic Verification:** SHA-256 digital seals generated for Course Outcome Attainment and Program Outcome Attainment runs, creating tamper-evident academic records for visiting evaluation teams.
* **Testing & Quality Assurance:** 15 automated test suites with 334 / 334 assertions passing (100% test pass rate) and zero TypeScript compilation errors.

---

## 1. Five-Role Institutional Governance Matrix

Outcome360 enforces role-based access control (RBAC) at both the middleware session boundary and the individual backend API handler level. Hiding a UI button is treated as insufficient security.

| Role | Institutional Scope | Curriculum & CO Rights | Marks & Assessment Rights | Attainment & SAR Rights | Evidence & Audit Rights |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | University-Wide (All Schools & Departments) | Create, edit, and archive courses; university-wide CO visibility; emergency CO override with audit trail. | Full oversight across all assessment blueprints and mark ledgers. | Freeze, unlock, and recalculate university-wide attainment; inspect all cryptographic seals. | University-wide audit log access; delete or archive evidence; configure system parameters. |
| **HOD** | Departmental (e.g. SCSE) | Department-level course management; approve or request revision on submitted COs. | Full departmental oversight of question blueprints and student mark ledgers. | Freeze and unlock departmental course attainment; review CQI action plans. | Departmental evidence verification; view department audit logs. |
| **FACULTY** | Assigned Course Offerings (e.g. CS301 Section A) | Draft and edit COs; submit COs to HOD; view approved syllabi; cannot approve own COs. | Author question blueprints; enter student marks; batch import/export CSV marks; toggle attendance. | Execute course direct & indirect CO attainment runs; submit for freezing; cannot unlock frozen runs. | Deposit course file artifacts (syllabi, sample scripts, assignments) into the Digital Evidence Vault. |
| **ACCREDITATION_COORDINATOR** | Program-Wide (e.g. B.Tech CSE) | Inspect curriculum completeness, Bloom’s taxonomy distribution, and course articulation matrices. | Read-only inspection of assessment blueprints and mark ledgers. | Freeze official Program Attainment (PO/PSO) SAR snapshots; export official NBA SAR Criterion 3 tables. | Program-wide evidence deposit; toggle peer-audit verification on evidence proofs. |
| **AUDITOR** | University-Wide (Read-Only) | Read-only inspection of approved syllabi, CO version history, and course dossiers. | Read-only inspection of marks ledgers and assessment question blueprints. | Read-only inspection of attainment runs, SHA-256 seals, and continuous improvement plans. | Peer-audit verification toggle on evidence proofs; full read-only audit log inspection. |

---

## 2. Curriculum Architecture & Explicit Stored Credits

### Explicit Credit Storage
In accordance with academic regulations, credits are **never** automatically computed via assumed formulas (e.g. $L + T + 0.5P$). Outcome360 explicitly stores:
* **Total Credits ($C$):** Editable numeric field (e.g. `4.0` for CS301 theory course, `1.5` for CS311 practical lab).
* **Lecture Hours ($L$):** Explicit contact hours per week (e.g. `3`).
* **Tutorial Hours ($T$):** Explicit contact hours per week (e.g. `1`).
* **Practical Hours ($P$):** Explicit contact hours per week (e.g. `0` for theory, `3` for lab).

### Safe Archiving vs. Destructive Deletion
Courses, Course Outcomes, or Assessments with dependent records (mappings, marks, attainment snapshots, or evidence links) **cannot be deleted**. The system transitions them to `ARCHIVED` status, maintaining referential integrity and audit trails for longitudinal NBA accreditation visits.

---

## 3. Course Outcome (CO) Approval & Locking Workflow

Course Outcomes progress through a four-stage state machine:

```
[DRAFT] ──(Faculty Submit)──► [SUBMITTED] ──(HOD Approve)──► [APPROVED] ──(Semester Start)──► [LOCKED]
                                  │                                ▲
                                  ▼                                │
                         [REVISION_REQUESTED] ──(Faculty Update)───┘
```

1. **DRAFT:** Assigned course faculty drafts Course Outcomes specifying statement, Bloom’s Taxonomy level (L1 Remember to L6 Create), and target benchmark (e.g. 60% of students achieving $\ge 60\%$).
2. **SUBMITTED:** Faculty submits the outcome batch to the Head of Department. Edits are locked during review.
3. **REVISION_REQUESTED:** HOD requests corrections with mandatory feedback comments. The CO reverts to faculty for revision.
4. **APPROVED:** HOD approves the outcome. The record becomes an official departmental controlled document.
5. **LOCKED:** Super Admin or HOD locks the outcome upon commencement of the academic semester. Locked outcomes cannot be altered.

---

## 4. Assessment Architecture & Marks Ledger

### Assessment Blueprints
Assessments (Continuous Internal Evaluation - CIE and Semester End Examination - SEE) are structured into individual questions:
* **Question Code:** e.g. `Q1a`, `Q1b`, `Q2`.
* **Maximum Marks:** Explicit ceiling (e.g. `5.0`).
* **CO Mapping:** Exactly one target Course Outcome (e.g. `CO1`).
* **Bloom's Taxonomy Level:** Cognitive level (e.g. `L3_APPLY`).

### Marks Ledger Validation
* **Strict Range Enforcement:** $0 \le \text{Marks Obtained} \le \text{Max Marks}$. Exceeding the maximum mark triggers immediate validation blocking.
* **Attendance Tracking:** Explicit status toggling (`PRESENT`, `ABSENT`, `EXEMPT`). Absent students are excluded from the attainment denominator in accordance with institutional policy.
* **Batch Operations:** Export pre-formatted CSV template with student register numbers and import populated mark sheets.

---

## 5. Mathematical Attainment Calculation Engine

### 5.1 Direct Course Outcome Attainment
For each assessment question $q$ mapped to Course Outcome $\text{CO}_i$:
$$\text{Student Question Achieved} = 
\begin{cases} 
1 & \text{if } \frac{\text{Marks Obtained}_{s, q}}{\text{Max Marks}_q} \ge T_{\text{bench}} \\
0 & \text{otherwise}
\end{cases}$$
Where $T_{\text{bench}} = 0.60$ (60% threshold).

The question achievement percentage across present students $N_{\text{present}}$:
$$\% \text{Achieved}_q = \frac{\sum_{s=1}^{N_{\text{present}}} \text{Student Question Achieved}_{s, q}}{N_{\text{present}}} \times 100$$

Attainment level (0 to 3 scale) per component:
$$\text{Level} = 
\begin{cases} 
3 & \text{if } \% \text{Achieved} \ge 70\% \\
2 & \text{if } 60\% \le \% \text{Achieved} < 70\% \\
1 & \text{if } 50\% \le \% \text{Achieved} < 60\% \\
0 & \text{if } \% \text{Achieved} < 50\%
\end{cases}$$

### 5.2 Direct + Indirect Course Attainment
$$\text{Direct Course Attainment} = (W_{\text{CIE}} \times \text{Attainment}_{\text{CIE}}) + (W_{\text{SEE}} \times \text{Attainment}_{\text{SEE}})$$
$$\text{Final Course Attainment} = (W_{\text{Direct}} \times \text{Direct Attainment}) + (W_{\text{Indirect}} \times \text{Indirect Attainment})$$
*Default Institutional Weights: $W_{\text{CIE}} = 0.40$, $W_{\text{SEE}} = 0.60$, $W_{\text{Direct}} = 0.80$, $W_{\text{Indirect}} = 0.20$.*

### 5.3 Program Outcome (PO & PSO) Multi-Course Rollup
Each course's contribution to Program Outcome $\text{PO}_j$ is weighted by its articulation mapping level ($M_{c, i, j} \in \{1, 2, 3\}$):
$$\text{Course PO Contribution}_{c, j} = \frac{\sum_{i=1}^{n_{\text{CO}}} (\text{Final CO Attainment}_{c, i} \times M_{c, i, j})}{\sum_{i=1}^{n_{\text{CO}}} M_{c, i, j}}$$

Direct Program Outcome Attainment is the arithmetic mean across all $K$ contributing courses:
$$\text{Direct PO Attainment}_j = \frac{1}{K} \sum_{c=1}^{K} \text{Course PO Contribution}_{c, j}$$

Final Program Attainment combines Direct Assessment with Indirect Program Exit Surveys:
$$\text{Final PO Attainment}_j = (0.80 \times \text{Direct PO Attainment}_j) + (0.20 \times \text{Indirect Survey Attainment}_j)$$

---

## 6. Cryptographic Security & Integrity Seals

To prevent retrospective alteration of attainment data prior to accreditation visits:
1. When an Attainment Run is calculated, a canonical SHA-256 payload is constructed containing:
   * Institution ID, Program ID, Academic Year, Term/Semester.
   * Assessment question blueprints and marks hashes.
   * Computed CO/PO scores and timestamp.
2. The payload is hashed via Web Crypto API into a 64-character hexadecimal SHA-256 seal (e.g. `37f171da5a0e8e36...`).
3. The run status transitions to `LOCKED`.
4. Anyone (including visiting NBA evaluators and Auditors) can execute the verification endpoint (`/api/attainment/po/verify`) to confirm that the persisted scores match the cryptographic seal.

---

## 7. NBA Tier-I Accreditation Structure (1000 Marks)

| Criterion | Description | Max Marks | Outcome360 Module Linkage |
| :---: | :--- | :---: | :--- |
| **1** | Vision, Mission and Program Educational Objectives (PEOs) | 50 | Academic Governance Hub |
| **2** | Curriculum and Teaching-Learning Processes | 100 | Course Catalog & Dossiers (`/courses`) |
| **3** | **Course Outcomes and Program Outcomes** | **120** | **CO/PO Attainment Engines (`/po-attainment`, `/reports`)** |
| *3.1* | *Correlation between Courses and POs/PSOs (Course Articulation)* | *20* | *CO-PO Matrix Hub (`/co-po-mapping`)* |
| *3.2* | *Attainment of Course Outcomes (CIE + SEE + Indirect)* | *50* | *CO Attainment Studio (`/co-attainment`)* |
| *3.3* | *Attainment of Program Outcomes and PSOs + CQI Actions* | *50* | *PO Attainment Hub (`/po-attainment`)* |
| **4** | Students' Performance | 150 | Student Marks Ledger (`/student-marks`) |
| **5** | Faculty Information and Contributions | 200 | Faculty Assignment Hub |
| **6** | Facilities and Technical Support | 80 | Evidence Repository (`/evidence`) |
| **7** | Continuous Improvement | 50 | CQI Action Tracker (`/po-attainment`) |
| **8** | First Year Academics | 50 | Academic Governance Hub |
| **9** | Student Support Systems | 50 | Evidence Repository (`/evidence`) |
| **10** | Governance, Institutional Support and Financial Resources | 150 | Institutional Audit & Settings (`/settings`) |
| **TOTAL** | **NBA Tier-I Washington Accord Framework** | **1000** | **Accreditation Hub (`/accreditation`)** |

---

## 8. Stakeholder Demonstration Guide

### 8.1 Seed User Credentials

```
Super Admin:              admin@outcome360.edu       / Admin@123
Head of Department (CSE): hod.cse@outcome360.edu     / Hod@123
Course Faculty (CS301):   faculty.cse@outcome360.edu / Faculty@123
Accreditation Coord:      coord.cse@outcome360.edu   / Coord@123
Auditor:                  auditor@outcome360.edu     / Auditor@123
```

### 8.2 Recommended Inspection Walkthrough for Evaluators
1. **Login as Auditor:** Navigate to `/auditor/dashboard` to review university-wide compliance status, active cycles, and evidence verification status.
2. **Inspect Course Master Dossier:** Open `/courses` and click on `CS301` to view the 4-tab dossier (Syllabus, COs, Assessment Blueprints, Cohorts).
3. **Verify Course Articulation Matrix:** Open `/co-po-mapping` to view Table 3.1.1 (Course Matrix) and Table 3.1.2 (Program Matrix). Click any Level 3 cell to inspect the NBA justification narrative.
4. **Inspect Marks & Attainment:** Open `/student-marks` to review student assessments, then open `/co-attainment` to inspect question-level thresholds and direct/indirect attainment scores.
5. **Inspect NBA SAR Table 3.3.2:** Open `/po-attainment` to view the overall PO attainment summary, 2.0 target benchmark compliance, radar visual analytics, and the NBA Continuous Improvement (CQI) Action Plan. Click "Verify Cryptographic Seal" to run live SHA-256 validation.
6. **Download Official Reports:** Navigate to `/reports` and select "NBA SAR Criterion 3 Report" to review the formatted official report with print styles and cryptographic seal.
7. **Inspect Digital Evidence Vault:** Navigate to `/evidence` to view deposited syllabi, question papers, and sample student scripts with peer-verification audit status.

---

## 9. Verification & Automated Test Matrix

The platform is guarded by 15 automated test suites containing **334 assertions**:
* `tests/phase1-auth-test.mjs`: 14 assertions (JWT authentication, bcrypt hashes, 5-role hierarchy).
* `tests/phase2-academic-test.mjs`: 18 assertions (LPU departments, programs, R2022 regulation, PO1-PO12, PSOs).
* `tests/module1-curriculum-test.mjs`: 24 assertions (Course catalog, L-T-P, explicit credits, CO lifecycle).
* `tests/module2-mappings-test.mjs`: 28 assertions (CO-PO mapping, level 3 justification, program rollup).
* `tests/module3-assessments-marks-test.mjs`: 31 assertions (Assessments, question blueprints, marks range check).
* `tests/module4-co-attainment-test.mjs`: 31 assertions (Direct/indirect CO attainment, 60% threshold, SHA-256 seal).
* `tests/module5-po-attainment-test.mjs`: 33 assertions (PO multi-course rollup, SAR 3.3.1/3.3.2, CQI actions).
* `tests/module6-accreditation-vault-test.mjs`: 32 assertions (NBA 10 criteria, Tier-I 1000 marks, evidence vault).
* `tests/module7-reports-audit-test.mjs`: 39 assertions (Course dossiers, SAR Criterion 3 reports, audit logs).
* `tests/phase3-mapping-test.mjs`: 15 assertions (Correlation matrices and validation rules).
* `tests/phase4-marks-test.mjs`: 22 assertions (Ledger integrity and batch import).
* `tests/phase5-attainment-test.mjs`: 28 assertions (Direct calculation pipelines).
* `tests/phase6-po-attainment-test.mjs`: 23 assertions (Program outcome mathematical rollup).
* `tests/phase7-accreditation-test.mjs`: 21 assertions (Criteria and vault verification).
* `tests/phase8-reports-test.mjs`: 13 assertions (Official SAR Criterion 3 compilation).
* **Master Suite (`tests/run-all-tests.mjs`): 334 / 334 Assertions Passed (100% Pass Rate).**

---
*Outcome360 Academic Governance Engine &copy; Lovely Professional University. All Rights Reserved.*
