# SmartLab Laboratory Management System - Technical Documentation

## Overview
**SmartLab** is an institutional laboratory management and manual authoring platform built for the **College of Information and Communications Technology (CICT) at STI West Negros University (STIWNU)**. It supports accredited BSIT elective courses, syllabus-aligned laboratory activities, rubrics, and automated academic quality assurance.

---

## Architecture & System Design

```
+--------------------------------------------------------------------+
|                             FRONTEND                               |
|                  React 18 + Vite + Pure CSS (CSS-in-JS)             |
|                                                                    |
|  [Role Views]        [Lab Manual Wizard]     [Quality Assurance]   |
|  - Super Admin       - Topic Contract Lock   - Alignment Scorecard |
|  - Admin             - Step A: Outline       - Safety Inspector    |
|  - Instructor        - Step B: Full Content  - Verification Stamp  |
|  - Student           - Offline PDF Export    - Publish Blockers    |
+---------------------------------+----------------------------------+
                                  |
                   REST API / Secure Backend Proxy
                                  |
+---------------------------------v----------------------------------+
|                             BACKEND                                |
|                   Express.js (server/index.js)                     |
|                                                                    |
|  - Topic Lock Engine (server/manualGenerator.js)                   |
|  - Step A: POST /api/manual/generate-outline                       |
|  - Step B: POST /api/manual/generate-full                          |
|  - Auditor: POST /api/manual/validate                              |
|  - Auto-Repair Section Healer (Max 2 retries)                      |
|  - PDF Streaming & Native Printing: /api/pdf-preview/:id/:filename |
+---------------------------------+----------------------------------+
                                  |
                OpenAI API / gpt-4o-mini (Zero Temp, Seed 42)
```

---

## 1. Topic Lock Enforcement
To prevent generic, hallucinated, or off-topic AI generation, every generation request is bound to an immutable **Topic Contract**:

```typescript
interface TopicContract {
  subjectCode: string;          // e.g. "INTE1049"
  subjectName: string;          // e.g. "IT Elective 3 (Robotics & Autonomous Systems)"
  topicTitle: string;           // e.g. "Line Following Robot with L298N Motor Driver and IR Sensors"
  courseLevel: string;          // e.g. "Undergraduate (BSIT 3rd Year)"
  learningObjectives: string[]; // From official syllabus (Bloom's taxonomy aligned)
  courseOutcomes: string[];     // e.g. ["CO1", "CO2"]
  prerequisites: string;        // e.g. "Basic Circuit Theory and C/C++ Programming"
  subtopics: string[];          // e.g. ["L298N Interfacing", "IR Sensor Calibration"]
  allowedScope: string;         // Boundaries preventing off-topic drift
}
```

### Prompt Guarding & Jailbreak Immunity
- All system prompts explicitly instruct the AI model that the **Topic Contract is authoritative and immutable**.
- If a user prompt, custom note, or uploaded reference file contains off-topic instructions (e.g. asking for baking recipes, cryptocurrency, or unrelated web frameworks), the generator rejects or discards the off-topic request and strictly confines generation to the Topic Contract.

---

## 2. Two-Step Generation Workflow

### Step A: Outline Generation & Approval
- The instructor selects a syllabus topic or enters subject/topic parameters.
- The AI authors an **Outline Only**:
  - Academic Manual Title & Experiment Title
  - 3 to 5 Specific Learning Objectives
  - Required Hardware, Software, and Components
  - **Laboratory Safety & Hazard Precautions** (ESD safety, voltage isolation, circuit protection)
  - Numbered Procedure Headings (Step 1, Step 2, ...)
  - Measurable Expected Deliverables / Results
  - Proposed Pre-Lab, In-Lab, and Post-Lab Questions
- The instructor reviews and can edit any outline item before authoring the full manual.

### Step B: Full Content Authoring
- Takes the approved outline and the immutable Topic Contract.
- Generates detailed, actionable step-by-step procedures, conceptual background, multiple-choice and short-answer pre-lab questions, milestone checks, and post-lab analytical troubleshooting problems.

---

## 3. Automatic Validation Pass & Self-Healing Loop

Immediately following Step B generation (or upon manual re-audit), the backend triggers a strict, impartial academic reviewer pass:

```json
{
  "topicAlignmentScore": 95,
  "offTopicSections": [],
  "unsupportedClaims": [],
  "missingObjectives": [],
  "safetyIssues": [],
  "verdict": "pass",
  "summaryNotes": "Manual meets all STIWNU academic and safety standards."
}
```

### Verdict Rules:
1. **PASS**: `topicAlignmentScore >= 85`, `offTopicSections` is empty, and `safetyIssues` is empty.
2. **REVISE**: `topicAlignmentScore` between 65 and 84, or minor missing objectives that can be corrected.
3. **REJECT**: `topicAlignmentScore < 65`, gross off-topic drift, or critical safety hazards.

### Auto-Repair Loop (Self-Healing)
- If `verdict !== "pass"`, the backend automatically isolates the failing sections (`offTopicSections`, `missingObjectives`, or `safetyIssues`).
- It initiates a targeted repair pass (up to 2 retries) re-prompting the model with corrective feedback.
- If issues remain after 2 retries, the manual is flagged with the remaining defects and presented to the instructor.

---

## 4. UI Safeguards & Publishing Blockers
1. **Alignment Scorecard**: Prominent visual badge (0-100) with color coding (Green >= 85, Amber 65-84, Red < 65).
2. **Per-Section Verification Checklist**:
   - Topic Scope Lock (✓ / ❌)
   - Objectives Coverage (✓ / ⚠️)
   - Technical Rigor (✓ / ⚠️)
   - Safety Protocols (✓ / 🚨)
3. **Publishing Blocker**:
   - The **"Approve & Publish"** button is **disabled** if:
     - `verdict === "reject"`, OR
     - `safetyIssues.length > 0`
   - A warning alert explains the block: *"Publishing Blocked: Cannot publish while verdict is REJECT or unresolved safety issues exist."*
4. **Verified by Instructor Checkbox**:
   - Editable checkbox stamping:
     - `verifiedByInstructor: true`
     - `verifiedByName: "[Instructor Name]"`
     - `verifiedAt: "[ISO Timestamp]"`
   - Stamped on the record and permanently persisted in the database.

---

## 5. Security & Roles
- **Super Admin & Admin**: Full system configuration, user approval, audit logs.
- **Instructor**: Topic and syllabus management, manual generation, outline approval, publishing.
- **Student**: Access to enrolled courses, viewing and downloading published manuals.
- **API Keys**: Never exposed to the browser or frontend bundle. All OpenAI requests flow through the backend proxy with strict CORS and rate limits.

---

## 6. Weekly Lab Manual Generation & Single Source of Truth Architecture

### Dedicated Manuals per Week-Block
- Every syllabus course features its own dedicated weekly laboratory manuals aligned with the Course Content table (e.g. `Week 1-2`, `Week 3-4`, `Week 5`, `Week 6-7`).
- General "Week 1..18" sequences are forbidden; week blocks mirror the exact structure in the syllabus. Exam week gaps (Prelim, Midterm, Pre-Final, Final) are preserved and never seeded or displayed.
- Activities are strictly scaled to the block's `labHours` (e.g., 3 hours = 1 focused activity; 6 hours = 2-part activity).

### Master Single Source of Truth Validator (`src/utils/syllabusValidator.js`)
To prevent topic contamination (e.g. mixing Robot Dynamics Fundamentals with Enterprise Architecture or Web Systems), every syllabus record undergoes strict validation before generation:
1. **Week Format Check**: Verifies that the week column contains strictly a week number or range (e.g., "5", "Week 5", "Week 1-2"). Long descriptions or text accidentally placed in the week column are immediately rejected.
2. **Subject-Topic Domain Match**: Enforces cross-domain keyword boundaries (`SUBJECT_DOMAIN_KEYWORDS`). For instance, `IT1919` cannot contain `TOGAF`, `ArchiMate`, `Docker`, `Kubernetes`, or `CSS Grid`.
3. **Learning Objectives Alignment**: Validates that all LOs belong strictly to the subject domain.
4. **Resolution Banner**: If conflicts occur, generation is disabled, and an explicit conflict alert is rendered with a one-click button to reset to the authoritative syllabus record (`OFFICIAL_SYLLABUS_TOPICS`).

### Concrete In-Lab Procedure Deliverables
Every In-Lab step produced by the AI generator contains concrete, verifiable parameters:
- `deliverable`: Named artifact (e.g. "Forward Kinematics Equation Sheet and Link Frame Diagram").
- `inputData`: Specific numerical or physical inputs (e.g. "Link lengths $L_1 = 15\\text{ cm}, L_2 = 10\\text{ cm}$, joint angles $\\theta_1 = 30^\\circ, \\theta_2 = 45^\\circ$").
- `expectedOutput`: Concrete numerical or visual output distinct from instruction text.
- `mappedLO`: Explicit mapping to one topic Learning Objective.

### Filename Standards
Exported laboratory manuals follow strict zero-padded institutional naming conventions:
- Word: `[CourseCode]_Week[ZeroPaddedWeek]_LabManual.docx` (e.g. `IT1919_Week05_LabManual.docx`, `INTE1015_Week01-02_LabManual.docx`).
- PDF: `[CourseCode]_Week[ZeroPaddedWeek]_LabManual.pdf` (e.g. `IT1919_Week05_LabManual.pdf`).

### Independent Week Storage & Regeneration Isolation
Manuals and questions are stored per subject + week (`courses/{code}/weekBlocks/{blockId}/labManual/main` and `DB.questions` partitioned by `blockId`). Re-generating a specific week replaces questions exclusively for that week-block, guaranteeing that other weeks remain completely untouched.

---

## 7. Universal Syllabus Ingestion, Mandatory Review Screen & Versioning

### Universal Multi-Format Syllabus Parser (`server/syllabusParser.js`)
SmartLab ingests official syllabus files in either PDF or DOCX format for any course without requiring hardcoded subject entries:
- **Text & Table Extraction**: Uses `pdf-parse` and `mammoth` to extract raw text and structural tables.
- **Scanned PDF Detection**: If the document yields fewer than 50 characters of selectable text, the endpoint rejects the upload with HTTP 422 (`isScanned: true`), instructing the user to upload a digital syllabus with a selectable text layer.
- **Strict Schema Enforcement**:
  ```json
  {
    "course": { "code": "ENGR1037", "title": "IT ELECTIVE 4", "units": 3, "prerequisite": "None" },
    "courseOutcomes": [{ "id": "CO1", "text": "..." }],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "learningObjectives": [{ "id": "LO1", "text": "...", "co": "CO1" }],
        "topics": ["..."],
        "teachingActivities": ["..."],
        "assessmentTasks": ["..."],
        "hours": 3,
        "type": "laboratory"
      }
    ],
    "exams": [{ "name": "Preliminary Examination", "afterBlockId": "w03" }],
    "warnings": []
  }
  ```
- **Authoritative Rules**:
  1. *Row Preservation*: Every row with a distinct week number in the Course Outline is its own block (e.g. Weeks 1-2, 3, 4-5, 6, 7-8, 9-10, 11-12, 13-14, 15-17 yields 9 blocks for ENGR1037).
  2. *Multi-LO Mappings*: Preserves multiple LOs sharing a block (such as LO8 and LO9 sharing Weeks 13-14).
  3. *Exam Segregation*: Preliminary, Midterm, Pre-Final, and Final exams are excluded from week blocks and stored in the `exams` array.
  4. *Activity Classification*: Categorized as `"laboratory"` (hands-on, coding, circuits, breadboarding) or `"lecture"` (theory, seatwork, discussion).
  5. *Conflicting CO Resolution*: Resolves copy-pasted/conflicting CO tables (e.g. Communication Systems table in a Robotics syllabus) in favor of the Course Evaluation Criteria page with explicit warnings.
  6. *Garbled Text Detection*: Detects merged assessment numbers (e.g. `'06 Quiz 1'`) and marks them as `NEEDS VERIFICATION` with a warning.

### Mandatory Review Screen (`src/components/SyllabusReviewModal.jsx`)
No syllabus data is saved or usable for generation until confirmed by an instructor/admin:
- **Editable Table**: Allows inline editing of course code, title, units, prerequisite, and description.
- **CO Management**: Instructors can view, edit, add, or delete Course Outcomes.
- **Block Configuration**: Supports block deletion, adding new blocks, editing topics, and merging adjacent blocks.
- **Warning Banners**: Displays all parser warnings with contextual badges.
- **Confirmation Action**: Saves the versioned syllabus to Firestore and local state.

### Versioning & Historical Immutability
- Re-uploading a syllabus increments the version counter (`v1` -> `v2` -> `v3`).
- Existing generated lab manuals retain their historical version tag (`syllabusVersion: 1`), ensuring that published student manuals are never retroactively corrupted by syllabus updates.

### Subject Audit & Alignment Flags
- Scans active subjects using `auditSubjects()`.
- Flags cross-contaminated subjects (e.g. `IT1919 Robot Dynamics` containing Web Systems topics or EA LOs) and unconfirmed subjects with `⚠️ Needs syllabus re-import`.
- Retains instructor oversight without destructive auto-modifications.

---

## Hierarchical Account Management & Automated Student Generation

### 1. Administrative Hierarchy

```
+--------------------------------------------------------------------------+
|                               SUPER ADMIN                                |
|  - Creates & provisions Admin accounts                                   |
|  - Manages Admin lifecycle (Active, Suspended, Inactive, Password Reset) |
|  - Global oversight across all Admins, Instructors, Students, & Audits   |
+------------------------------------+-------------------------------------+
                                     |
                                     v
+------------------------------------+-------------------------------------+
|                                   ADMIN                                  |
|  - Creates & provisions Faculty / Instructor accounts                    |
|  - Assigns Instructors to Academic Departments                           |
|  - Manages Faculty lifecycle (Active, Inactive, Password Reset)          |
|  - Monitors student accounts & class list imports across departments     |
+------------------------------------+-------------------------------------+
                                     |
                                     v
+------------------------------------+-------------------------------------+
|                            FACULTY / INSTRUCTOR                          |
|  - Manages subjects, syllabi, and laboratory activities                  |
|  - Imports Class Lists (.xlsx / .csv) for assigned subjects & sections   |
|  - Distributes one-time credentials to students                          |
|  - Monitors student enrollment status & activity submissions             |
+------------------------------------+-------------------------------------+
                                     |
                                     v
+------------------------------------+-------------------------------------+
|                                   STUDENT                                |
|  - Authenticates via Email or Student ID                                 |
|  - Enforced first-login password change (mustChangePassword flag)        |
|  - Multi-subject enrollment under a single unified student identity      |
|  - Accesses published laboratory manuals and submits outputs             |
+--------------------------------------------------------------------------+
```

### 2. Class List Import & Student Account Generation Engine
- **Supported Formats**: Excel (`.xlsx`) and Comma-Separated Values (`.csv`).
- **Standard Columns**: `Student ID`, `First Name`, `Last Name`, `Middle Name`, `Email Address`, `Course / Program`, `Year Level`, `Section`, `Subject`.
- **Pre-Import Validation**:
  - Checks for missing required fields (Student ID, First Name, Last Name, Email).
  - Detects duplicate student IDs within the uploaded batch.
  - Checks against existing Firestore user records to differentiate between new registrations and existing student enrollments.
- **Account Generation & Password Security**:
  - For new students: Generates a high-entropy temporary password (e.g. `SL@...#...`).
  - Passwords are encrypted with SHA-256 before storing in Firestore (`passwordHash`). Plaintext passwords are never persisted.
  - Accounts are initialized with `mustChangePassword: true`.
  - For existing students: Preserves their current account and password, and automatically registers a new entry in `enrollments`.
- **Credential Export**:
  - Faculty can view temporary passwords via a one-time toggle on the import summary screen.
  - Generates a downloadable Excel credential distribution sheet (`.xlsx`) containing student identifiers and temporary credentials.

### 3. First-Login Password Change Guard
- A non-dismissible modal (`ForcePasswordChangeModal.jsx`) intercepts any student session where `currentUser.mustChangePassword === true`.
- Enforces an 8+ character minimum with strength validation.
- Updates Firebase Authentication and the Firestore user profile, setting `mustChangePassword: false` and logging the action in `auditLog`.


