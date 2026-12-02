/**
 * Canonical Sidebar Configurations for all SMARTLAB Roles
 * Uses semantic Lucide icon keys mapped via AppIcon.
 */

export const STUDENT_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "subjects", icon: "subjects", label: "Subjects" },
      { key: "manuals", icon: "manuals", label: "Lab Manuals" },
      { key: "activities", icon: "activities", label: "Activities" },
      { key: "enroll", icon: "enroll", label: "Join Subject" },
      { key: "results", icon: "results", label: "My Results" },
    ],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "logout", label: "Logout" }],
  },
];

export const INSTRUCTOR_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "subjects", icon: "subjects", label: "My Subjects" },
      { key: "students", icon: "students", label: "My Students" },
      { key: "topics", icon: "topics", label: "Lab Topics" },
      { key: "manuals", icon: "manuals", label: "Lab Manuals" },
    ],
  },
  {
    label: "Class Management",
    items: [
      { key: "import-classlist", icon: "import-classlist", label: "Import Class List" },
      { key: "import-history", icon: "import-history", label: "Import History" },
    ],
  },
  {
    label: "Reports",
    items: [
      { key: "submissions", icon: "submissions", label: "Submissions" },
      { key: "reports", icon: "results", label: "Academic Reports" },
    ],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "logout", label: "Logout" }],
  },
];

export const ADMIN_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "instructors", icon: "instructors", label: "Faculty Management" },
      { key: "subjects", icon: "subjects", label: "All Subjects" },
      { key: "students", icon: "students", label: "Student Accounts" },
      { key: "imports", icon: "imports", label: "Class List Imports" },
      { key: "topics", icon: "topics", label: "All Topics" },
      { key: "reports", icon: "results", label: "Academic Reports" },
    ],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "logout", label: "Logout" }],
  },
];

export const getSuperAdminSidebarItems = (pendingCount = 0) => [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      {
        key: "pending",
        icon: "pending",
        label: "Pending Approvals",
        ...(pendingCount > 0 ? { count: pendingCount } : {}),
      },
      { key: "accounts", icon: "accounts", label: "Account Management" },
    ],
  },
  {
    label: "System",
    items: [
      { key: "reports", icon: "results", label: "Academic Reports" },
      { key: "history", icon: "history", label: "Audit Logs" },
      { key: "logout", icon: "logout", label: "Logout" },
    ],
  },
];
