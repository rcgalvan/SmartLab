import * as XLSX from "xlsx";

/**
 * Normalizes headers to standard keys
 */
function normalizeKey(k) {
  const s = String(k || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (s.includes("studentid") || s === "id" || s === "studentno" || s === "studentnumber") return "studentId";
  if (s.includes("firstname") || s === "fname" || s === "first") return "firstName";
  if (s.includes("lastname") || s === "lname" || s === "last" || s === "surname") return "lastName";
  if (s.includes("middlename") || s === "mname" || s === "middle" || s === "mi") return "middleName";
  if (s.includes("email") || s === "emailaddress") return "email";
  if (s.includes("course") || s === "program" || s === "degree") return "course";
  if (s.includes("year") || s === "yearlevel" || s === "level") return "yearLevel";
  if (s.includes("section") || s === "sec" || s === "class") return "section";
  if (s.includes("subject") || s === "subjectcode" || s === "coursecode") return "subject";
  return s;
}

/**
 * Generates and downloads a sample Excel template for class list imports
 */
export function downloadClassListTemplate(format = "xlsx") {
  const sampleData = [
    {
      "Student ID": "2024-00001",
      "First Name": "Juan",
      "Last Name": "Dela Cruz",
      "Middle Name": "Santos",
      "Email Address": "juan.delacruz@wnu.sti.edu.ph",
      "Course / Program": "BSIT",
      "Year Level": "3rd Year",
      "Section": "IT3A",
      "Subject": "INTE1015",
    },
    {
      "Student ID": "2024-00002",
      "First Name": "Maria",
      "Last Name": "Santos",
      "Middle Name": "Reyes",
      "Email Address": "maria.santos@wnu.sti.edu.ph",
      "Course / Program": "BSIT",
      "Year Level": "3rd Year",
      "Section": "IT3A",
      "Subject": "INTE1015",
    },
    {
      "Student ID": "2024-00003",
      "First Name": "Alex",
      "Last Name": "Garcia",
      "Middle Name": "Lopez",
      "Email Address": "alex.garcia@wnu.sti.edu.ph",
      "Course / Program": "BSCS",
      "Year Level": "3rd Year",
      "Section": "IT3A",
      "Subject": "INTE1015",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  // Auto-fit column widths
  ws["!cols"] = [
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 30 },
    { wch: 18 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Class List Template");

  const fileName = `SmartLab_Class_List_Template.${format === "csv" ? "csv" : "xlsx"}`;
  XLSX.writeFile(wb, fileName, { bookType: format === "csv" ? "csv" : "xlsx" });
}

/**
 * Parses an uploaded .xlsx or .csv file into an array of student objects
 */
export function parseClassListFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file provided."));
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: "array" });
        if (!wb.SheetNames || wb.SheetNames.length === 0) {
          reject(new Error("Uploaded spreadsheet contains no sheets."));
          return;
        }

        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(ws, { defval: "" });

        if (!rawJson || rawJson.length === 0) {
          reject(new Error("Uploaded file contains no student records."));
          return;
        }

        const normalizedRecords = rawJson.map((row, idx) => {
          const item = {};
          Object.keys(row).forEach((k) => {
            const normK = normalizeKey(k);
            item[normK] = String(row[k] || "").trim();
          });

          // Compute full name if missing or separate
          const firstName = item.firstName || "";
          const lastName = item.lastName || "";
          const middleName = item.middleName || "";
          const fullName = item.fullName || [firstName, middleName, lastName].filter(Boolean).join(" ");

          return {
            rowNumber: idx + 2, // 1-based index plus header
            studentId: item.studentId || "",
            firstName,
            lastName,
            middleName,
            fullName,
            email: item.email || "",
            course: item.course || "",
            yearLevel: item.yearLevel || "",
            section: item.section || "",
            subject: item.subject || "",
          };
        });

        resolve(normalizedRecords);
      } catch (err) {
        reject(new Error("Failed to parse file: " + (err.message || "Invalid or corrupted file.")));
      }
    };

    reader.onerror = () => reject(new Error("Error reading file from disk."));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Validates parsed class list records against existing database records
 */
export function validateClassListRecords(records, existingUsers = [], selectedSubject = {}) {
  const seenIds = new Set();
  const seenEmails = new Set();

  const existingMap = new Map();
  (existingUsers || []).forEach((u) => {
    if (u.studentId) existingMap.set(String(u.studentId).trim().toLowerCase(), u);
    if (u.email) existingMap.set(String(u.email).trim().toLowerCase(), u);
    if (u.username) existingMap.set(String(u.username).trim().toLowerCase(), u);
  });

  let validNewCount = 0;
  let validExistingCount = 0;
  let invalidCount = 0;

  const previewRows = records.map((r) => {
    const errors = [];
    const idClean = String(r.studentId || "").trim();
    const idLower = idClean.toLowerCase();

    // 1. Check Student ID presence
    if (!idClean) {
      errors.push("Missing Student ID");
    }

    // 2. Check Name presence
    if (!r.firstName || !r.lastName) {
      if (!r.fullName) {
        errors.push("Missing First Name or Last Name");
      }
    }

    // 3. Check Email format if provided
    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) {
      errors.push("Invalid Email format");
    }

    // 4. Check for duplicate ID in the uploaded file
    if (idClean) {
      if (seenIds.has(idLower)) {
        errors.push("Duplicate Student ID in file");
      } else {
        seenIds.add(idLower);
      }
    }

    // 5. Check if user already exists in system database
    const existingUser = idClean ? existingMap.get(idLower) : null;
    const existingByEmail = r.email ? existingMap.get(r.email.toLowerCase()) : null;
    const match = existingUser || existingByEmail;

    let status = "valid_new";
    let statusLabel = "Valid (New Student)";
    let statusBadge = "b-green";

    if (errors.length > 0) {
      status = "invalid";
      statusLabel = errors.join("; ");
      statusBadge = "b-red";
      invalidCount++;
    } else if (match) {
      status = "valid_existing";
      statusLabel = `Existing Student (${match.name || match.fullName}) — Will Enroll`;
      statusBadge = "b-blue";
      validExistingCount++;
    } else {
      validNewCount++;
    }

    return {
      ...r,
      studentId: idClean,
      fullName: r.fullName || `${r.firstName} ${r.lastName}`.trim(),
      status,
      statusLabel,
      statusBadge,
      errors,
      existingUserId: match ? (match.id || match.uid) : null,
      existingUser: match || null,
      subjectCode: r.subject || selectedSubject.code || "",
    };
  });

  return {
    previewRows,
    stats: {
      total: records.length,
      validNew: validNewCount,
      validExisting: validExistingCount,
      invalid: invalidCount,
    },
  };
}

/**
 * Generates an Excel distribution sheet for instructors with temporary credentials
 */
export function exportCredentialsSheet(results, meta = {}) {
  const rows = results.map((r, idx) => ({
    "No.": idx + 1,
    "Student ID": r.studentId,
    "Full Name": r.name || r.fullName,
    "Login Email / Username": r.email || r.username || r.studentId,
    "Temporary Password": r.tempPassword || "(Existing account)",
    "Subject": meta.subjectCode || r.subject || "",
    "Section": meta.section || r.section || "",
    "Status": r.status || "Created",
    "First Login Requirement": r.isNew ? "Must change password on first login" : "Enrolled (Existing credentials active)",
    "Instructions": "Sign in at SMARTLAB (https://smartlab-aaea9.firebaseapp.com) using your Student ID/Email and temporary password. You must set a new personal password upon first login.",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 6 },
    { wch: 15 },
    { wch: 25 },
    { wch: 30 },
    { wch: 20 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
    { wch: 35 },
    { wch: 50 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Student Credentials");

  const sub = meta.subjectCode || "Class";
  const sec = meta.section ? `_${meta.section}` : "";
  const dateStr = new Date().toISOString().split("T")[0];
  const fileName = `SmartLab_Credentials_${sub}${sec}_${dateStr}.xlsx`;

  XLSX.writeFile(wb, fileName, { bookType: "xlsx" });
}
