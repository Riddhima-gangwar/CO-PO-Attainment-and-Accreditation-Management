# Outcome360 — NBA OBE & Attainment Management Platform

Outcome360 is a full-stack Outcome-Based Education (OBE) and NBA accreditation management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Prisma ORM**.

---

## 1. Architecture & LPU OBE Workflow

Outcome360 models Lovely Professional University's evaluation structure (**CA-1**, **CA-2**, **CA-3**, **MTE**, **ETE**) end-to-end:

1. **Course & CO Setup (`/courses`)**: Manage department courses, assign faculty sections, and configure Bloom-leveled Course Outcomes (`CO1–CO5`).
2. **CO–PO / CO–PSO Articulation (`/co-po-mapping`)**: Interactive click-to-cycle (`—`, `1`, `2`, `3`) matrix with Bloom auto-fill and live row/column averages.
3. **Assessment Blueprints (`/assessments`)**: Faculty map exam questions (`Q1`, `Q2`...) to `CO1–CO5` with max marks, weightages, and topics.
4. **Student Marks & Live CO Engine (`/student-marks`)**: Question-wise marks entry, CSV template download/import, and automatic Direct CO attainment recalculation (`60%` target benchmark).
5. **HOD Governance & SAR Criterion 3 (`/hod/dashboard`)**: Department-wide KPIs, CO attainment ledger, closed-loop CQI directives, at-risk student watchlist, PO1–PO12 / PSO1–PSO2 rollup, SHA-256 cryptographic lock, and SAR CSV export.

---

## 2. Two-Role RBAC & Demo Credentials

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **HOD (Governance & Audit)** | `hod.cse@outcome360.edu` | `password123` | Full `/hod/dashboard`, `/courses`, `/co-po-mapping`; **Read-Only Audit** on `/assessments`; **Read-Only Audit** on `/student-marks` with explicit **Unlock HOD Override** toggle |
| **Faculty (Execution)** | `david.chen@outcome360.edu` | `password123` | Create/delete assessment blueprints on `/assessments`; enter/import student marks & trigger CO recalculation on `/student-marks` |

---

## 3. Key API Endpoints

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Production health & Prisma DB connectivity check (`courses`, `assessments`, `studentMarks` counts) |
| `/api/courses` | `GET`, `POST` | Department-scoped course catalog & creation |
| `/api/co-po-mapping` | `GET`, `POST` | CO–PO / CO–PSO articulation matrix & `AuditLog` persistence |
| `/api/assessments` | `GET`, `POST`, `DELETE` | LPU exam blueprints (`CA-1`, `CA-2`, `CA-3`, `MTE`, `ETE`) with HOD read-only enforcement |
| `/api/student-marks` | `GET`, `POST` | Question-wise marks ledger, bounds validation, & live `AttainmentRun` CO recalculation |
| `/api/hod/*` | `GET`, `POST` | HOD overview, CO ledger, CQI directives, at-risk watchlist, SAR matrix, SHA-256 lock & CSV export |

---

## 4. Known Limitations

- **SAR PDF Export**: Currently exports official NBA SAR Criterion 3 data as structured CSV; formatted PDF generation is slated for the next release.
- **Multi-Department Dean Rollup**: Cross-department Executive Dean comparison dashboards are scoped for the next milestone.

---

## 5. AI Engineering Log (Week 1–13)

| Milestone | Scope | Verification |
| :--- | :--- | :--- |
| **HOD Dashboard (`/hod/dashboard`)** | 4-tab visual-first governance, 360° omnisearch, CQI loop, SAR matrix, SHA-256 lock | `npx tsc --noEmit` + live Prisma API verification |
| **Courses (`/courses`)** | Department course catalog, CO1–CO5 generator drawer, faculty section assignment | `npx tsc --noEmit` + live `POST` outcomes & offerings |
| **CO–PO Mapping (`/co-po-mapping`)** | Click-to-cycle `PO1–PO12` & `PSO1–PSO2` matrix with Bloom auto-fill | `npx tsc --noEmit` + live `GET`/`POST` matrix persistence |
| **Assessments (`/assessments`)** | LPU `CA-1..CA-3, MTE, ETE` blueprints, CO marks strip, 100% weightage tracker | `npx tsc --noEmit` + live `GET`/`POST`/`DELETE` |
| **Student Marks (`/student-marks`)** | Marks ledger, CSV import/export, live `AttainmentRun` CO recalculation | `npx tsc --noEmit` + bounds check (`400`) & `POST` (`200`) |
| **Week-13 Production Lock** | Two-role RBAC (`HOD` audit vs `Faculty` execution), `/api/health`, `README.md` | `npx tsc --noEmit` + `npm run build` |

### Create a staff account

Open **Staff & roles → Create staff account**, enter the staff member’s name, university email, role, department and login password, then select **Create account**. The account is active immediately. The staff member signs in with the university email and password.

Run `node tests/admin-invitations-test.cjs` to check the admin pages and staff account lifecycle with a disposable SQLite database.
