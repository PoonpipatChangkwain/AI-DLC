# AI-DLC — AI-Driven Development Lifecycle
# Version 2.0 — Merged with AWS awslabs/aidlc-workflows

> **Version:** 2.0.0
> **Author:** Poon
> **Base Reference:** [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0)
> **Last Updated:** 2026-06-01

---

## Overview

AI-DLC (AI-Driven Development Lifecycle) คือ framework สำหรับการพัฒนาซอฟต์แวร์ที่ขับเคลื่อนโดย AI อย่างเป็นระบบ v2.0 นี้ merge แนวคิดจาก AWS awslabs/aidlc-workflows เข้ากับ methodology ของ Poon เพื่อให้ได้ framework ที่สมบูรณ์ที่สุด

### สิ่งที่ได้จาก AWS Base
- `aidlc-state.md` — Workflow state tracking & session resumption
- `audit.md` — Complete raw-input audit trail
- Extension opt-in system — security/testing เป็น optional layer
- Adaptive depth levels — ปรับ detail ตาม complexity อัตโนมัติ
- Overconfidence prevention — default to asking, ไม่ assume
- Question file format — ถามใน `.md` file ไม่ใช่ inline chat
- Context clearing guideline — clear context ทุก gate

### สิ่งที่ Poon เพิ่มเข้าไป (ที่ AWS ไม่มี)
- **5 Why / Why-Why Analysis** — เจาะ root requirement ก่อน design
- **NFR loop ที่สมบูรณ์** — NFR Requirements → NFR Design เป็น explicit step
- **LLM-as-Judge loop** — threshold + max 5 iterations per unit
- **Operations Phase จริง** — monitoring, logging, deploy, rollback (AWS ยัง placeholder)
- **Infrastructure Design** — explicit step พร้อม template
- **API.md + DATABASE.md** — governance artifacts
- **Company folder template** — อิง ML Pipeline template จริง
- **Human Gate checkpoints** — 4 จุดที่ AI ต้องหยุดรอ approval

---

## Workflow Overview

```
User Request
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│   🔵 INCEPTION PHASE                                      │
│   Workspace Detection → [Reverse Engineering] →           │
│   Requirements Analysis → [User Stories] →                │
│   Workflow Planning → [Application Design] →              │
│   [Units Generation]                                      │
└──────────────────────────────────────────────────────────┘
     │
     ▼ (ทำซ้ำต่อ unit)
┌──────────────────────────────────────────────────────────┐
│   🟢 CONSTRUCTION PHASE                       max 5x loop │
│   [Functional Design] → [NFR Requirements] →              │
│   [NFR Design] → [Infrastructure Design] →                │
│   Code Generation → Build and Test                        │
│   LLM-as-Judge score ≥ threshold → Next Unit              │
└──────────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│   🟠 OPERATIONS PHASE                                     │
│   Monitoring → Logging → Deploy Decision → Verification   │
└──────────────────────────────────────────────────────────┘
     │
     ▼
  Complete
```

---

## MANDATORY: State & Audit Tracking (จาก AWS)

ทุก project ที่ใช้ AI-DLC ต้องมีโฟลเดอร์นี้:

```
aidlc-docs/
├── aidlc-state.md          ← track phase/stage progress ทุก interaction
├── audit.md                ← raw user input ทุก interaction พร้อม timestamp
├── inception/
│   ├── plans/
│   ├── reverse-engineering/  (brownfield only)
│   ├── requirements/
│   ├── user-stories/
│   └── application-design/
├── construction/
│   ├── plans/
│   ├── {unit-name}/
│   │   ├── functional-design/
│   │   ├── nfr-requirements/
│   │   ├── nfr-design/
│   │   ├── infrastructure-design/
│   │   └── code/
│   └── build-and-test/
└── operations/
```

### aidlc-state.md Format

```markdown
# AI-DLC State Tracking

## Project Information
- **Project Name**: [ชื่อ]
- **Project Type**: [Greenfield/Brownfield]
- **Start Date**: [ISO timestamp]
- **Current Phase**: [INCEPTION/CONSTRUCTION/OPERATIONS]
- **Current Stage**: [Stage Name]

## Workspace State
- **Existing Code**: [Yes/No]
- **Reverse Engineering Needed**: [Yes/No]
- **Workspace Root**: [Absolute path]

## Stage Progress
| Stage | Status | Timestamp |
|---|---|---|
| Workspace Detection | COMPLETE | 2026-06-01T10:00:00Z |
| Requirements Analysis | IN_PROGRESS | 2026-06-01T10:05:00Z |
| ... | ... | ... |

## Extension Configuration
| Extension | Enabled | Opted-in At |
|---|---|---|
| Security Baseline | YES | Requirements Analysis |
| Property-based Testing | NO | Requirements Analysis |

## Unit Progress
| Unit | Functional Design | NFR | Code Gen | Score | Status |
|---|---|---|---|---|---|
| unit-auth | COMPLETE | COMPLETE | COMPLETE | 82/100 | DONE |
| unit-dashboard | IN_PROGRESS | - | - | - | - |
```

### audit.md Format

```markdown
## [Stage Name] — [Interaction Type]
**Timestamp**: 2026-06-01T10:05:33Z
**User Input**: "[COMPLETE RAW INPUT — ห้าม summarize หรือ paraphrase]"
**AI Response**: "[Action taken หรือ response summary]"
**Context**: [Stage, decision, artifact created]

---
```

> ⚠️ **CRITICAL RULES สำหรับ audit.md:**
> - Capture user's COMPLETE RAW INPUT ทุกครั้ง ห้าม summarize
> - Log ทุก interaction ไม่ใช่แค่ approval
> - APPEND เท่านั้น ห้าม overwrite ทั้งไฟล์
> - ใช้ ISO 8601 timestamp ทุกครั้ง

---

## MANDATORY: Question File Format (จาก AWS)

**ห้ามถามคำถามใน chat โดยตรง** — ทุก clarifying question ต้องสร้างเป็นไฟล์ `.md` แยก

```markdown
# [Phase Name] Questions

Please answer each question by filling the letter after [Answer]: tag.

## Question 1
[คำถามที่ชัดเจนและ specific]

A) [ตัวเลือกที่ 1]

B) [ตัวเลือกที่ 2]

C) [ตัวเลือกที่ 3]

X) Other (please describe after [Answer]: tag below)

[Answer]: 

## Question 2
...
```

> Rules:
> - ทุก question ต้องมี option "Other/X" เป็น option สุดท้ายเสมอ
> - แต่ละ option ต้องมี blank line คั่น (CommonMark compatibility)
> - หลังจาก user ตอบแล้ว ต้อง validate ทุก answer ก่อน proceed
> - ถ้าพบ contradiction ให้สร้าง `*-clarification-questions.md` เพิ่ม

---

## MANDATORY: Extension System (จาก AWS, ปรับ)

Extension คือ optional rule sets ที่ user เลือก opt-in ตอน Requirements Analysis

```
aidlc-rule-details/
└── extensions/
    ├── security/
    │   └── baseline/
    │       ├── security-baseline.md          ← full rules (load เมื่อ opt-in)
    │       └── security-baseline.opt-in.md   ← opt-in prompt
    ├── testing/
    │   └── property-based/
    │       ├── property-based-testing.md
    │       └── property-based-testing.opt-in.md
    └── [custom extensions ของคุณ]
```

**Opt-in prompt format (ใส่ใน requirements questions file):**

```markdown
## Extension: Security Rules
Should security extension rules be enforced for this project?

A) Yes — enforce as blocking constraints (แนะนำสำหรับ production)

B) No — skip (เหมาะสำหรับ PoC หรือ prototype)

X) Other

[Answer]: 
```

Extension ที่ enabled = **blocking constraint** — ถ้าไม่ผ่าน rule จะ block stage นั้น

---

## MANDATORY: Adaptive Depth Principle (จาก AWS)

ทุก stage ที่ execute ต้องสร้าง artifact ครบ แต่ **depth ของ detail ปรับตาม complexity**

| Factor | ผลต่อ Depth |
|---|---|
| Request clarity | ยิ่งชัด → depth น้อยลง |
| Problem complexity | ยิ่งซับซ้อน → depth มากขึ้น |
| Scope (1 file vs system-wide) | system-wide → comprehensive |
| Risk level | high risk → ละเอียดกว่า |
| Greenfield vs Brownfield | Brownfield → ต้องอ่าน existing code ก่อน |

**Principle: "Create exactly the detail needed — no more, no less"**

---

## MANDATORY: Overconfidence Prevention (จาก AWS)

> **Default to asking. อย่า assume.**

- ถ้ามี ambiguity ใดๆ → ถาม ก่อน proceed
- ตรวจสอบ user responses ทุกครั้งว่ามี contradiction ไหม
- ถ้าเจอ vague response ("depends", "maybe", "not sure") → ถาม follow-up
- ดีกว่าถามมากเกินไป ดีกว่า implement ผิด

---

## Phase 1 — INCEPTION PHASE 🔵

> **เป้าหมาย:** เข้าใจ context, root requirement, และออกแบบระบบก่อนเขียนโค้ดทุกครั้ง

---

### 1.1 Workspace Detection `[MANDATORY]`

**วัตถุประสงค์:** ทำความเข้าใจ environment และ codebase ที่มีอยู่

**Steps:**
1. **MANDATORY**: Log initial user request ใน audit.md (COMPLETE RAW INPUT)
2. ตรวจสอบว่ามี `aidlc-docs/aidlc-state.md` ไหม
   - ถ้ามี → Resume จาก last stage (Session Continuity)
   - ถ้าไม่มี → เริ่ม project ใหม่
3. Scan workspace เพื่อระบุ:

| หมวด | รายละเอียดที่ต้องระบุ |
|---|---|
| **Project Type** | Web App / API Service / CLI / ML Pipeline / Library / etc. |
| **Technology Stack** | Language, Framework, Runtime version |
| **Architecture Style** | Monolith / Microservices / Serverless / Event-driven |
| **Current State** | Greenfield (ใหม่) / Brownfield (มี code เดิม) |
| **Entry Points** | Main files, config files, environment files |
| **Dependencies** | Package manager, key libraries, external services |

4. Create `aidlc-docs/aidlc-state.md` พร้อม initial state
5. **MANDATORY**: Log findings ใน audit.md
6. Auto-proceed to next stage

#### Session Continuity (เมื่อ resume project เดิม)

```markdown
**Welcome back! Existing AI-DLC project detected.**

Project: [name] | Phase: [phase] | Last completed: [stage]
Next step: [description]

A) Continue where you left off ([next step])
B) Review a previous stage
X) Other

[Answer]: 
```

เมื่อ resume ต้องโหลด artifacts จาก stages ก่อนหน้าทั้งหมดก่อน proceed

#### 1.1.1 Reverse Engineering `[CONDITIONAL]`

> **เงื่อนไข:** Brownfield project + ยังไม่มี reverse engineering artifacts

**Steps:**
1. อ่านโครงสร้าง directory และ file naming conventions
2. วิเคราะห์ entry points หลัก
3. Trace data flow: input → processing → output
4. ระบุ design patterns ที่ใช้
5. บันทึก technical debt ที่พบ
6. สร้าง artifacts ใน `aidlc-docs/inception/reverse-engineering/`:
   - `architecture.md` — system overview
   - `code-structure.md` — folder/module breakdown
   - `api-documentation.md` — existing API inventory
   - `technology-stack.md` — stack และ dependencies
   - `component-inventory.md` — list of all components

> **⛔ Human Gate 1:** Wait for explicit user approval ก่อน proceed

---

### 1.2 Requirements Analysis `[MANDATORY]`

**วัตถุประสงค์:** เข้าใจ requirement ที่แท้จริง ไม่ใช่แค่สิ่งที่ user พูดถึง

#### 5 Why / Why-Why Analysis (Poon's Addition)

AI ต้องใช้หลักการนี้เพื่อเจาะหา **root requirement** ก่อน design

```
[User บอก] → Why? → Why? → Why? → Why? → Why?
                                             ↓
                                   Root Requirement
```

**ตัวอย่าง:**
```
User: "อยากทำระบบ login"
Why 1: ทำไมต้องมี login?       → เพื่อแยก user แต่ละคน
Why 2: ทำไมต้องแยก?            → เพราะ data ของแต่ละคนต่างกัน
Why 3: data อะไรที่ต่างกัน?    → ประวัติการสั่งซื้อ
Why 4: ทำไมต้องเก็บประวัติ?    → เพื่อให้ซื้อซ้ำได้เร็ว
Why 5: ทำไมต้องซื้อซ้ำเร็ว?   → เพิ่ม conversion rate

Root Requirement: เพิ่ม conversion rate ผ่าน personalization
→ Login เป็นแค่ mechanism ไม่ใช่ goal
```

#### Adaptive Depth Assessment

**Minimal** — ใช้เมื่อ request ชัดเจน, simple
**Standard** — ใช้เมื่อ complexity ปานกลาง
**Comprehensive** — ใช้เมื่อ complex, high-risk, system-wide

#### สิ่งที่ต้องเข้าใจ

**Business Flow:** กระบวนการธุรกิจ, stakeholders, business rules
**Data Flow:** Input → Transform → Output → Persist
**Agent Flow** *(ถ้ามี AI component)*: agent ไหนทำอะไร, handoff ระหว่าง agent

#### Artifact ที่ต้องสร้าง

- `aidlc-docs/inception/requirements/requirement-verification-questions.md` — (ถ้ามีข้อสงสัย)
- `aidlc-docs/inception/requirements/requirements.md` — finalized requirements

> **⛔ Human Gate 2:** Wait for explicit approval ก่อน proceed

#### 1.2.1 User Stories `[CONDITIONAL]`

> **เงื่อนไข:** มี user-facing features หรือต้องการ alignment กับ product team

**Skip เมื่อ:**
- Pure internal refactoring ไม่มี user impact
- Simple bug fix isolated scope
- Infrastructure changes ไม่มี user-facing effects

**Format:**
```
As a [ประเภทผู้ใช้],
I want to [การกระทำ],
So that [ผลลัพธ์/คุณค่า]
```

**Acceptance Criteria:**
```
Given [บริบท]
When [เหตุการณ์]
Then [ผลลัพธ์ที่คาดหวัง]
```

**Artifacts:** `aidlc-docs/inception/user-stories/stories.md`, `personas.md`

---

### 1.3 Workflow Planning `[MANDATORY]`

**วัตถุประสงค์:** สร้าง execution plan และแสดงให้ user เห็นก่อนเริ่มทำงาน

**Steps:**
1. โหลด context ทั้งหมดจาก stages ก่อนหน้า
2. กำหนดว่า stage ไหนจะ EXECUTE หรือ SKIP และทำไม
3. กำหนด depth level ของแต่ละ stage
4. สร้าง `aidlc-docs/inception/plans/execution-plan.md`

**Format ของ execution-plan.md:**
```markdown
# AI-DLC Execution Plan

## Inception Phase
| Stage | Decision | Reason |
|---|---|---|
| Workspace Detection | ✅ EXECUTE (MANDATORY) | Always runs |
| Reverse Engineering | ⏭ SKIP | Greenfield project |
| Requirements Analysis | ✅ EXECUTE (MANDATORY) | Always runs |
| User Stories | ✅ EXECUTE | Has user-facing features |
| Application Design | ✅ EXECUTE | New system design needed |
| Units Generation | ✅ EXECUTE | Multiple components |

## Construction Phase
| Unit | Functional Design | NFR | Infrastructure | Reason |
|---|---|---|---|---|
| unit-auth | ✅ | ✅ | ✅ | Complex business logic + performance NFR |
| unit-dashboard | ✅ | ⏭ | ⏭ | UI logic, no special NFR |

## Operations Phase
Deploy target: [ถามจาก user]
Monitoring: [ระบุ]
```

> **⛔ Human Gate 3:** User ต้อง approve execution plan ก่อน AI จะเริ่ม construct ใดๆ
> User สามารถ request stage inclusion/exclusion ได้ก่อน approve

---

### 1.4 Application Design `[CONDITIONAL]`

> **เงื่อนไข:** New system หรือ refactor architecture อย่างมีนัยสำคัญ

**วัตถุประสงค์:** ออกแบบ software architecture ที่ maintainable, scalable, testable

#### หลักการออกแบบที่ต้องยึดถือ

- **Separation of Concerns:** แยก Service, Repository, Controller, Model
- **Wrapper with Class:** encapsulate logic ด้วย class เพื่อ testability
- **Config Centralization:** config ทุกตัวอยู่ใน config file เดียว
- **Query Isolation:** SQL ทุกตัวเก็บใน `/query` folder แยก
- **Interface/Contract First:** define interface ก่อน implement
- **Dependency Injection:** inject dependency เพื่อ testability

#### โครงสร้างโฟลเดอร์แนะนำ

โครงสร้างนี้อิงจาก ML Pipeline Template มาตรฐาน

```
project/                               ← root
├── README.md
├── requirements.txt                   ← Dependencies หลัก (local run)
├── run_pipeline.py                    ← Entry point รัน end-to-end local
│
├── configs/                           ← Infrastructure & environment config
│   ├── base-vars.yml
│   ├── dev/
│   │   ├── vars.yml
│   │   └── terraform.tfvars
│   └── prd/
│       ├── vars.yml
│       └── terraform.tfvars
│
├── docker/                            ← 1 Dockerfile ต่อ 1 pipeline stage
│   ├── docker-compose.yaml
│   ├── s1_<stage>/Dockerfile
│   └── s2_<stage>/Dockerfile
│
├── cicd/                              ← CI/CD pipeline definitions
│   └── pipeline.yaml
│
├── pipelines/                         ← Orchestration compiler
│   ├── component.py
│   ├── pipeline_compiler.py
│   └── pipeline_config.py
│
├── run-local/                         ← Trigger pipeline จาก local
│   ├── requirements.txt
│   ├── run-pipeline.sh
│   └── trigger_pipeline.py
│
├── docs/                              ← Documentation artifacts
│   ├── ARCHITECTURE.md                ← ⭐ AI-DLC generated
│   ├── API.md                         ← ⭐ ถ้ามี API
│   └── DATABASE.md                    ← ⭐ ถ้ามี DB
│
└── src/
    ├── config/
    │   ├── config.py                  ← Pydantic schema validation
    │   ├── config.yaml                ← ค่า config จริง
    │   └── custom_function.py
    │
    ├── model/                         ← 1 class ต่อ 1 model type
    │   ├── base_model.py              ← Abstract base class
    │   ├── model_factory.py           ← Factory pattern
    │   ├── <ModelA>_model.py
    │   └── dummy_model.py             ← Template สำหรับ model ใหม่
    │
    ├── pipeline/                      ← 1 folder ต่อ 1 stage
    │   ├── s1_<stage>/
    │   │   ├── main.py
    │   │   ├── requirements.txt
    │   │   └── services/
    │   └── s2_<stage>/
    │       ├── main.py
    │       ├── requirements.txt
    │       └── services/
    │
    ├── query/                         ← SQL templates รวมไว้ที่เดียว
    │   └── <query>.sql
    │
    └── utils/                         ← Shared utilities ข้าม stage
        ├── db_utils.py
        ├── storage_utils.py
        ├── file_utils.py
        ├── date_utils.py
        ├── model_registry_utils.py
        ├── notification/
        └── log_config/
```

#### หลักการออกแบบใน Template

| Pattern | ตำแหน่ง | เหตุผล |
|---|---|---|
| Config Centralization | `src/config/config.yaml` + Pydantic | แก้ได้จุดเดียว, validate type |
| Query Isolation | `src/query/*.sql` | SQL ไม่ปน business logic |
| Stage Isolation | `src/pipeline/s{N}_<stage>/` | deploy และ test แยกกันได้ |
| Model Abstraction | `base_model.py` + Factory | เพิ่ม model ใหม่โดยไม่แก้ pipeline |
| Shared Utils | `src/utils/` | ไม่ duplicate code ข้าม stage |
| Env Separation | `configs/dev/` vs `configs/prd/` | Config แยกตาม env |
| Container per Stage | `docker/s{N}_<stage>/Dockerfile` | Dependencies แยกต่อ stage |

#### Output หลัก: `docs/ARCHITECTURE.md`

ต้องครอบคลุม: System overview, Component responsibilities, Data flow diagram, Technology decisions + เหตุผล, NFR ที่ architecture ต้องรองรับ

#### 1.4.1 API Documentation `[CONDITIONAL]`

> **เงื่อนไข:** ระบบมี API (REST, GraphQL, gRPC, WebSocket)

สร้าง `docs/API.md` สำหรับ API Governance:

```markdown
## POST /api/v1/auth/login

| Field | Value |
|---|---|
| **File** | src/controllers/auth.controller.py |
| **Line** | 45-78 |
| **Method** | POST |
| **Auth Required** | No |
| **Version** | v1 |
| **Owner** | Auth Service |

### Input
{ "email": "string", "password": "string" }

### Output 200
{ "token": "JWT", "expiresAt": "ISO8601", "user": {...} }

### Output 401
{ "error": "INVALID_CREDENTIALS", "message": "string" }
```

#### 1.4.2 Database Documentation `[CONDITIONAL]`

> **เงื่อนไข:** ระบบมี database หรือ data warehouse

สร้าง `docs/DATABASE.md` สำหรับ Data Governance:

```markdown
## Table: users

**วัตถุประสงค์:** เก็บ account ของผู้ใช้งาน

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | UUID | No | Primary key |
| email | VARCHAR(255) | No | Unique identifier |
| password_hash | VARCHAR(255) | No | Bcrypt hash |

**Features ที่ใช้:** US-001 Login, US-002 Register
**Indexes:** `idx_users_email` (unique)
**Relations:** → orders.user_id, → sessions.user_id
```

---

### 1.5 Units Generation `[CONDITIONAL]`

> **เงื่อนไข:** ระบบซับซ้อนพอที่จะแบ่งเป็น units แยกกันได้

**วัตถุประสงค์:** แตก design ออกเป็น units ขนาดเล็กตาม **MVP Elaboration**

**นิยาม Unit:** functional block ที่มี single responsibility, test ได้อิสระ, มี input/output ชัดเจน

```markdown
## Unit: [ชื่อ]

### Requirements
- Functional: [สิ่งที่ unit นี้ต้องทำ]
- Non-Functional: [performance, security constraints]
- Dependencies: [unit อื่นที่ต้องมีก่อน]
- Stories: [US-XXX ที่ map กับ unit นี้]

### Design
- Component diagram
- Interface ที่ expose ออกมา

### Test Criteria
- Unit test cases (happy path + edge cases)
- Coverage target: ≥ 80%
```

**MVP Elaboration Priority:**
```
Priority 1 (Core MVP):    unit-A, unit-B
Priority 2 (Enhanced):   unit-C
Priority 3 (Future):     unit-D
```

**Artifact:** `aidlc-docs/inception/application-design/unit-of-work.md`

---

## Phase 2 — CONSTRUCTION PHASE 🟢

> **เป้าหมาย:** สร้าง code ที่ผ่าน quality threshold ด้วย per-unit loop สูงสุด 5 รอบ

```
For each unit:
┌─────────────────────────────────────────────────────────────┐
│  [Functional Design] → [NFR Requirements] → [NFR Design] → │
│  [Infrastructure Design] → Code Generation → Build & Test   │
│           ↑                                       │          │
│           └──── LLM-as-Judge score < threshold ───┘          │
│                                                              │
│  score ≥ threshold OR iteration = 5 → Next Unit             │
└─────────────────────────────────────────────────────────────┘
```

**หมายเหตุ:** แต่ละ unit ต้องสร้างให้เสร็จ (design + code + test) ก่อนไป unit ถัดไป

---

### 2.1 Functional Design `[CONDITIONAL, per-unit]`

> **เงื่อนไข:** มี complex business logic, new data models, หรือ business rules

**Output:** sequence diagram, function signatures, edge cases, error handling strategy

```
Client → Controller → Service → Repository → DB
                ↓
         Validate Input
                ↓
         Business Logic
                ↓
         Persist Data
                ↓
         Return Response
```

**Artifact:** `aidlc-docs/construction/{unit}/functional-design/functional-design.md`

> **2-option gate:** Request Changes | Continue to Next Stage

---

### 2.2 NFR Requirements `[CONDITIONAL, per-unit]`

> **เงื่อนไข:** มี performance, security, scalability requirement

**Template:**

```markdown
## NFR: [Unit / Feature]

### Performance
- API Response: P50 < 100ms, P95 < 500ms, P99 < 1000ms
- Throughput: ≥ [N] req/sec
- Concurrent: รองรับ [N] connections

### Reliability
- Uptime: ≥ 99.9%
- Error Rate: < 0.1%

### Security
- Auth: JWT RS256, expire 1h
- Rate Limit: max 100 req/min per IP
- Input Validation: sanitize ทุก user input

### Scalability
- Stateless design
- DB connection pool: max [N]
```

**Artifact:** `aidlc-docs/construction/{unit}/nfr-requirements/nfr-requirements.md`

> **2-option gate:** Request Changes | Continue to Next Stage

---

### 2.3 NFR Design `[CONDITIONAL, per-unit]`

> **เงื่อนไข:** NFR Requirements ถูก execute และมีผลต่อ implementation approach

การออกแบบที่ต้องพิจารณา:
- Caching strategy (Redis / in-memory / CDN)
- Async processing (Queue / Worker)
- Connection pooling
- Circuit breaker + retry logic (exponential backoff)
- Observability (structured logging, metrics, tracing)

**Artifact:** `aidlc-docs/construction/{unit}/nfr-design/nfr-design.md`

> **2-option gate:** Request Changes | Continue to Next Stage

---

### 2.4 Infrastructure Design `[CONDITIONAL, per-unit]`

> **เงื่อนไข:** ต้องการ infrastructure component ใหม่ หรือ deployment environment

```markdown
## Infrastructure: [Unit]

### Compute
- Service: [ECS/K8s/Lambda]
- CPU/Memory/Replicas: min [N], max [N]

### Database
- Type: [PostgreSQL/Redis/...]
- Instance: [size]
- Backup: daily, [N]-day retention

### Networking
- Load Balancer: [ALB/NLB]
- SSL/TLS: Certificate

### Estimated Monthly Cost: ~$[N]
```

**Artifact:** `aidlc-docs/construction/{unit}/infrastructure-design/infrastructure-design.md`

> **2-option gate:** Request Changes | Continue to Next Stage

---

### 2.5 Code Generation `[MANDATORY, per-unit]`

**Two-part execution:**

**Part 1 — Planning:** สร้าง code generation plan พร้อม checkbox steps ก่อน execute
**Part 2 — Generation:** execute approved plan

#### Coding Standards

```
✅ Type annotations ทุก function
✅ Docstring / JSDoc ทุก public method
✅ Error handling ครบ (ไม่มี bare except)
✅ ไม่มี hardcoded secrets หรือ config values
✅ ทุก external call มี timeout
✅ Structured logging ทุก significant event
✅ Function length ≤ 50 lines
✅ Test เขียนก่อน code (TDD approach)
```

#### Checkbox Tracking (MANDATORY)

ต้อง mark checkbox `[x]` ทันทีหลังทำ step เสร็จ ใน same interaction
ห้าม complete work โดยไม่ update checkbox

**Artifact:** code files + `aidlc-docs/construction/{unit}/code/code-summary.md`

> **2-option gate:** Request Changes | Continue to Next Stage

---

### 2.6 Build and Test `[MANDATORY]`

**วัตถุประสงค์:** ตรวจสอบคุณภาพด้วย automated testing + LLM-as-Judge

#### Test Levels

| Level | วัตถุประสงค์ | Target |
|---|---|---|
| **Unit Test** | test individual function | ≥ 80% coverage |
| **Integration Test** | test component interaction | ≥ 60% coverage |
| **NFR Test** | validate performance metrics | ตาม NFR spec |
| **Security Test** | OWASP basic checks | Critical issues = 0 |

#### LLM-as-Judge Evaluation

```markdown
## Judge Criteria

| Dimension | Weight | Description |
|---|---|---|
| Correctness | 30% | ทำงานตาม requirements |
| Code Quality | 25% | Readability, maintainability |
| Error Handling | 20% | ครอบคลุม edge cases |
| NFR Compliance | 15% | ตรง performance/security NFR |
| Test Coverage | 10% | Test ครอบคลุมพอ |

Threshold: Score ≥ 75/100 → Pass
Max Iterations: 5 ครั้ง
```

#### Loop Logic

```python
iteration = 1
while score < 75 and iteration <= 5:
    identify_issues()    # AI ระบุปัญหาชัดเจนก่อน
    improve_code()
    run_tests()
    score = llm_judge()
    iteration += 1

if score >= 75:
    proceed_to_next_unit()
else:
    escalate_to_human_review()  # บันทึก issues ทั้งหมด
```

**Artifacts:**
- `aidlc-docs/construction/build-and-test/build-instructions.md`
- `aidlc-docs/construction/build-and-test/unit-test-instructions.md`
- `aidlc-docs/construction/build-and-test/integration-test-instructions.md`
- `aidlc-docs/construction/build-and-test/build-and-test-summary.md`

> **⛔ Human Gate 4:** Confirm ก่อน proceed to Operations

---

## Phase 3 — OPERATIONS PHASE 🟠

> **เป้าหมาย:** ตรวจสอบระบบหลัง build และจัดการ deployment, monitoring

---

### 3.1 System Monitoring

```markdown
### Infrastructure Metrics
- CPU Usage — alert > 80% sustained 5 นาที
- Memory Usage — alert > 85%
- Disk I/O — throughput และ latency
- Network — in/out bytes/sec

### Application Metrics
- Request Rate (req/sec)
- Error Rate (%) — alert > 1%
- P95/P99 Latency — alert เมื่อเกิน NFR threshold
- Concurrent Connections

### Business Metrics
- Active Users, Transaction Volume, Feature Usage
```

---

### 3.2 Logging Strategy

| Log Type | วัตถุประสงค์ | Retention | Format |
|---|---|---|---|
| **Application Logs** | debug, info, error | 30 วัน | JSON structured |
| **Access Logs** | HTTP request/response | 90 วัน | Combined format |
| **Audit Logs** | user actions, data changes | 1 ปี | JSON + actor/action |
| **Security Logs** | auth events, permission denied | 1 ปี | JSON + IP/user/timestamp |

**Structured Log Format:**
```json
{
  "timestamp": "2026-06-01T10:00:00.000Z",
  "level": "INFO",
  "service": "auth-service",
  "trace_id": "abc-123",
  "user_id": "uuid",
  "action": "user.login",
  "duration_ms": 45,
  "status": "success"
}
```

---

### 3.3 Deployment

**AI ถาม user ก่อนทุกครั้ง:**

```markdown
## Deployment Decision

A) Deploy now
B) Skip deployment (save artifacts only)
X) Other

[Answer]: 

---

## Deploy Target (ถ้าตอบ A)

A) Cloud (AWS / GCP / Azure)
B) On-Premises
C) PaaS (Railway / Render / Fly.io)
D) Hybrid
X) Other

[Answer]: 
```

#### CI/CD Pipeline Template

```yaml
stages:
  1_build:
    - Install dependencies
    - Type check / lint
    - Unit tests

  2_test:
    - Integration tests
    - Security scan (SAST)
    - NFR tests (load test subset)

  3_review:
    - ⚠️ Human approval gate (production only)

  4_deploy:
    - Build container / artifact
    - Push to registry
    - Deploy to target
    - Health check

  5_verify:
    - Smoke tests
    - Monitor error rate 5 นาทีแรก
    - Auto-rollback ถ้า error rate > threshold
```

#### Rollback Strategy

```markdown
## Trigger Conditions
- Error rate > 5% ภายใน 10 นาทีแรก
- P95 latency เพิ่ม > 2x จาก baseline
- Health check fail > 3 ครั้งติดกัน

## Rollback Steps
1. Switch traffic กลับ previous version (blue-green)
2. Verify rollback ด้วย smoke test
3. Create incident report

## Data Rollback
- Database snapshot ก่อน deploy ทุกครั้ง
- Down migration script ต้องพร้อมก่อน migrate
```

---

### 3.4 Post-Deploy Verification

```markdown
Immediate (0-5 นาที):
- [ ] Health endpoint ตอบ 200
- [ ] Error rate < 0.1%
- [ ] Response time อยู่ใน NFR

Short-term (5-30 นาที):
- [ ] Key user flows ทำงานได้
- [ ] DB connections stable
- [ ] ไม่มี memory leak

Ongoing (1-24 ชั่วโมง):
- [ ] Audit logs ถูกต้อง
- [ ] Background jobs ทำงานตาม schedule
- [ ] External integrations ยังทำงาน
```

---

## Appendix

### A. MANDATORY vs CONDITIONAL

| สัญลักษณ์ | ความหมาย |
|---|---|
| 🟩 **MANDATORY** | ต้องทำทุกครั้ง ไม่มีข้อยกเว้น |
| 🟨 **CONDITIONAL** | ทำเมื่อเงื่อนไขที่ระบุเป็นจริง |

### B. Human Approval Gates (4 จุด)

| Gate | เมื่อไหร่ | ทำไม |
|---|---|---|
| **Gate 1** | หลัง Reverse Engineering | ยืนยัน existing system analysis ก่อนออกแบบ |
| **Gate 2** | หลัง Requirements Analysis | ยืนยัน requirements ก่อน design |
| **Gate 3** | หลัง Workflow Planning | approve execution plan ก่อน construct |
| **Gate 4** | หลัง Build & Test pass | approve ก่อน deploy to production |

### C. Context Management (จาก AWS)

> Clear context ทุก natural decision point (gate) เพราะ AI ต้องการ full chain of artifacts

- Context ที่เก็บใน files (audit.md, aidlc-state.md, artifacts) จะยังอยู่หลัง clear
- Clear context ที่ gate = low-risk เพราะ work ถูก save ไว้แล้ว
- Resume ทำได้โดย AI อ่าน aidlc-state.md + load artifacts จาก stages ที่ผ่านมา

### D. Document Artifacts Summary

| ไฟล์ | Phase | MANDATORY/CONDITIONAL |
|---|---|---|
| `aidlc-docs/aidlc-state.md` | ทุก phase | MANDATORY |
| `aidlc-docs/audit.md` | ทุก phase | MANDATORY |
| `docs/ARCHITECTURE.md` | Inception 1.4 | CONDITIONAL |
| `docs/API.md` | Inception 1.4.1 | CONDITIONAL (ถ้ามี API) |
| `docs/DATABASE.md` | Inception 1.4.2 | CONDITIONAL (ถ้ามี DB) |
| `aidlc-docs/inception/plans/execution-plan.md` | Inception 1.3 | MANDATORY |
| Unit specs | Inception 1.5 | CONDITIONAL |

### E. Glossary

| คำศัพท์ | ความหมาย |
|---|---|
| **NFR** | Non-Functional Requirement — quality attribute |
| **LLM-as-Judge** | ใช้ LLM ประเมิน code quality แทน human reviewer |
| **5 Why** | ถามทำไม 5 ครั้งเพื่อหา root requirement |
| **Human Gate** | จุดที่ AI หยุดรอ human approval |
| **Brownfield** | Project ที่มี existing codebase |
| **Greenfield** | Project ที่เริ่มใหม่จาก scratch |
| **Adaptive Depth** | ปรับ detail level ตาม complexity อัตโนมัติ |
| **Audit Trail** | บันทึก raw input ทุก interaction สำหรับ traceability |
| **Extension** | Optional rule set ที่ user opt-in (security, testing) |
| **IaC** | Infrastructure as Code |

### F. Sources & Attribution

| Component | Source |
|---|---|
| Core workflow structure (3-phase) | Original concept — Poon |
| 5 Why analysis | Original — Poon |
| LLM-as-Judge loop | Original — Poon |
| Operations Phase (monitoring, rollback) | Original — Poon |
| Company folder template | Poon's ML Pipeline Template |
| `aidlc-state.md` concept | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| `audit.md` concept | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| Extension opt-in system | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| Adaptive depth levels | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| Overconfidence prevention | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| Question file format | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |
| Context clearing guideline | [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0) |

---

*AI-DLC v2.0 — Poon × AWS awslabs/aidlc-workflows (MIT-0)*
