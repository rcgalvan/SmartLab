# SmartLab - Institutional Laboratory Management System

SmartLab is an enterprise laboratory management, manual authoring, and automated student enrollment platform developed for the College of Information and Communications Technology (CICT) at STI West Negros University (STIWNU).

## Core Capabilities

- **Hierarchical Role-Based Account Management**:
  - **Super Admin**: Provisions and oversees Admin accounts; maintains global audit visibility.
  - **Admin**: Manages Faculty and Instructor accounts, department assignments, and monitors student account imports.
  - **Faculty / Instructor**: Manages laboratory coursework, subject syllabus alignment, manual authoring, and student class list imports.
  - **Student**: Accesses published laboratory manuals, exercises, and submissions with enforced first-login password updates.
- **Automated Class List Import & Student Account Generation**:
  - Supports `.xlsx` and `.csv` formatted class lists.
  - Pre-import data validation with interactive preview.
  - Cryptographically hashed temporary password generation with one-time credential distribution sheet.
  - Multi-subject enrollment support without redundant user accounts.
- **Laboratory Manual Authoring & Syllabus Alignment**:
  - Syllabus parsing and automated week-block structuring.
  - Topic Contract enforcement ensuring strict syllabus alignment.
  - Dual document generation (Instructor Manuals with solution keys & Student Manuals).
  - High-fidelity PDF export with institutional letterhead formatting.
- **Institutional Security & Compliance**:
  - Role-based Firestore security rules enforcing the administrative hierarchy.
  - SHA-256 hashed password storage.
  - Immutable audit logging for all account provisioning, profile updates, and status modifications.

## Tech Stack

- **Frontend**: React 18, Vite, Lucide Icons, Pure CSS & Modern CSS-in-JS
- **Backend & Services**: Node.js, Express.js, Firebase Auth & Firestore, SheetJS (XLSX)
- **Document Generation**: HTML2Canvas, JSPDF, Docx

## Getting Started

### Installation
```bash
npm install
```

### Development Server
```bash
npm run dev
```

### Production Build
```bash
npm run build
```
