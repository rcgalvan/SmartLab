# SmartLab Feature Matrix

| Feature Module | Requirement | Status | Implementation Details |
| :--- | :--- | :--- | :--- |
| **Topic Lock** | Immutable Topic Contract | **Complete** | Formed from subject code, title, course level, syllabus LOs, and COs. Enforced in `server/manualGenerator.js` with prompt-level jailbreak immunity. |
| **Topic Lock** | User Override Prevention | **Complete** | System prompt explicitly forbids user notes or external files from overriding the authorized Topic Contract. |
| **Two-Step Generation** | Step A: Outline Only | **Complete** | Generates title, objectives, materials, safety, procedure headings, expected results, and questions for instructor review. |
| **Two-Step Generation** | Step B: Full Content from Approved Outline | **Complete** | Generates detailed step-by-step procedures, pre-lab background, questions, milestone checks, and post-lab analysis strictly based on the approved outline. |
| **Academic Validation** | Automatic Reviewer AI Pass | **Complete** | Impartial validation pass returning `{ topicAlignmentScore (0-100), offTopicSections, unsupportedClaims, missingObjectives, safetyIssues, verdict }`. |
| **Academic Validation** | Auto-Repair / Healing Loop | **Complete** | Automatically re-generates defective/missing sections up to 2 retries when verdict is not "pass". |
| **Safety Governance** | Safety Hazard Blocker | **Complete** | Enforces that verdict cannot be "pass" if any lab safety issue is identified; blocks manual publishing until safety precautions are resolved. |
| **UI Safeguards** | Alignment Scorecard | **Complete** | Visual gauge showing topic alignment score (0-100) and verdict badge (PASS, REVISE, REJECT). |
| **UI Safeguards** | Per-Section Checklist | **Complete** | Section verification checkmarks for Scope Lock, Objectives Met, Technical Rigor, and Safety Protocols. |
| **UI Safeguards** | Publishing Blocker | **Complete** | Disables "Approve & Publish" button when verdict is "reject" or when safety issues exist. |
| **UI Safeguards** | Instructor Verification Stamp | **Complete** | Checkbox with live timestamp and instructor name (`verifiedByInstructor`, `verifiedAt`, `verifiedByName`). |
| **Role-Based Access** | Super Admin & Admin | **Complete** | User approvals, audit logs, system-wide course oversight preserved. |
| **Role-Based Access** | Instructor | **Complete** | Subject/topic authoring, two-step manual generation, outline editing, publishing. |
| **Role-Based Access** | Student | **Complete** | Enrollment via access codes, viewing and downloading published lab manuals. |
| **Export & Print** | PDF Export & Native Print Preview | **Complete** | Authentic STI WNU CICT letterhead on all pages, top-level `/api/pdf-preview` streaming with `doc.autoPrint()` and clean filenames. |
| **Engineering Rigor** | Safe JSON Parsing | **Complete** | Robust regex markdown-fence stripper, bracket extraction, and retry mechanism. |
| **Weekly Selection** | Mandatory Week-Block Selector | **Complete** | Dropdown & visual chip selector listing strictly the course's week blocks (exams excluded). Generate disabled until block is chosen. |
| **Weekly Selection** | Read-Only Scope Preview Card | **Complete** | Displays topic, subtopics, mapped LOs, COs, lab hours, and target filename before generation. |
| **Single Source of Truth** | Anti-Contamination Master Validator | **Complete** | Enforces in `syllabusValidator.js`: (1) code matches topic, (2) all LOs belong to subject domain, (3) Week field holds only week number/label. |
| **Single Source of Truth** | Conflict Alert Banner & Quick-Fix | **Complete** | Red conflict banner detailing mismatched fields; blocks generation and provides 1-click fix to reset to authoritative syllabus. |
| **AI Prompt Contract** | Concrete In-Lab Steps | **Complete** | In-lab steps mandate named `deliverable`, `inputData`, `expectedOutput`, and Bloom's `mappedLO`. Replaces generic instructions. |
| **Academic Validation** | Stage 2 Impartial Topic Auditor | **Complete** | Returns `{ offTopicItems, unmappedLOs, concreteStepsCheck, topicAlignmentScore, verdict, reason }`. Auto-regenerates failing sections (max 2 retries). |
| **UI Safeguards** | Per-Section Topic Alignment Badge | **Complete** | Live badges on Pre-Lab, In-Lab, and Post-Lab cards showing alignment score and verdict. Disables Publish on "reject". |
| **Data Isolation** | Per-Week Storage & Regeneration Isolation | **Complete** | Questions and manuals stored per subject + week. Regenerating one week updates that week only, leaving all other weeks untouched. |
| **Export & Print** | Standardized Filename Formatting | **Complete** | Zero-padded naming convention (e.g. `IT1919_Week05_LabManual.docx` and `IT1919_Week05_LabManual.pdf`). |
| **Syllabus Ingestion** | Universal PDF/DOCX Parser | **Complete** | Multi-format parser in `server/syllabusParser.js` extracting course metadata, weekBlocks, COs, LOs, exams, and warnings without hardcoding. |
| **Syllabus Ingestion** | Scanned PDF Detection | **Complete** | Detects non-selectable scanned PDFs (< 50 characters text) and returns HTTP 422 with actionable instructor notification. |
| **Syllabus Ingestion** | Conflicting CO & Garbled Text Warnings | **Complete** | Resolves conflicting CO tables in favor of Evaluation Criteria with explicit warnings; flags merged assessment numbers ('06 Quiz 1') as NEEDS VERIFICATION. |
| **Review & Confirmation** | Mandatory Review Screen | **Complete** | `SyllabusReviewModal.jsx` table allowing instructors to edit course metadata, manage COs, add/merge/delete week blocks, and verify LO mappings before saving. |
| **Syllabus Versioning** | Versioned Confirmation (v1, v2) | **Complete** | Confirmed syllabi increment version tags on re-import; existing generated lab manuals retain their historical syllabus version. |
| **Subject Audit** | Domain Mismatch Detection | **Complete** | Audits subjects against domain rules; flags unconfirmed or cross-contaminated subjects with `⚠️ Needs syllabus re-import`. |
| **Weekly Generation** | Dynamic Confirmed Blocks & Lecture Toggle | **Complete** | Populates week selector dynamically from confirmed syllabus; supports `[ ] Generate activity sheet instead` for lecture blocks. |

