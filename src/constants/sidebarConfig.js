/**
 * Canonical Sidebar Configurations for all SMARTLAB Roles
 * Ensures persistent, visible, and uniform sidebar navigation across all pages and views.
 */

export const STUDENT_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      { key: "subjects", icon: "📚", label: "Subjects" },
      { key: "manuals", icon: "📑", label: "Lab Manuals" },
      { key: "activities", icon: "📋", label: "Activities" },
      { key: "enroll", icon: "🔑", label: "Join Subject" },
      { key: "results", icon: "📊", label: "My Results" },
    ],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "🚪", label: "Logout" }],
  },
];

export const INSTRUCTOR_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      { key: "subjects", icon: "📚", label: "My Subjects" },
      { key: "students", icon: "👥", label: "My Students" },
      { key: "topics", icon: "🔬", label: "Lab Topics" },
      { key: "manuals", icon: "📑", label: "Lab Manuals" },
    ],
  },
  {
    label: "Class Management",
    items: [
      { key: "import-classlist", icon: "📥", label: "Import Class List" },
      { key: "import-history", icon: "📜", label: "Import History" },
    ],
  },
  {
    label: "Reports",
    items: [{ key: "submissions", icon: "📋", label: "Submissions" }],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "🚪", label: "Logout" }],
  },
];

export const ADMIN_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      { key: "instructors", icon: "👨‍🏫", label: "Faculty Management" },
      { key: "subjects", icon: "📚", label: "All Subjects" },
      { key: "students", icon: "🎓", label: "Student Accounts" },
      { key: "imports", icon: "📜", label: "Class List Imports" },
      { key: "topics", icon: "🔬", label: "All Topics" },
    ],
  },
  {
    label: "Account",
    items: [{ key: "logout", icon: "🚪", label: "Logout" }],
  },
];

export const getSuperAdminSidebarItems = (pendingCount = 0) => [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      {
        key: "pending",
        icon: "⏰",
        label: "Pending Approvals",
        ...(pendingCount > 0 ? { count: pendingCount } : {}),
      },
      { key: "accounts", icon: "👥", label: "Account Management" },
    ],
  },
  {
    label: "System",
    items: [
      { key: "history", icon: "📜", label: "Audit Logs" },
      { key: "logout", icon: "🚪", label: "Logout" },
    ],
  },
];
