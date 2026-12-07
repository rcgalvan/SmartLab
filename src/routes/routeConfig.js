export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  UNAUTHORIZED: "/unauthorized",
  NOT_FOUND: "/404",

  // Admin routes
  ADMIN: {
    DASHBOARD: "/admin/dashboard",
    INSTRUCTORS: "/admin/instructors",
    SUBJECTS: "/admin/subjects",
    SECTION_CHECKLIST: "/admin/section-checklist",
    STUDENTS: "/admin/students",
    TOPICS: "/admin/topics",
    REPORTS: "/admin/reports",
  },

  // Super Admin routes
  SUPER_ADMIN: {
    DASHBOARD: "/super-admin/dashboard",
    ACCOUNTS: "/super-admin/accounts",
    ACADEMIC_TERM: "/super-admin/academic-term",
    AUDIT: "/super-admin/audit",
    REPORTS: "/super-admin/reports",
  },

  // Instructor routes
  INSTRUCTOR: {
    DASHBOARD: "/instructor/dashboard",
    SUBJECTS: "/instructor/subjects",
    STUDENTS: "/instructor/students",
    TOPICS: "/instructor/topics",
    MANUALS: "/instructor/manuals",
    IMPORT_CLASS_LIST: "/instructor/import-class-list",
    IMPORT_HISTORY: "/instructor/import-history",
    SUBMISSIONS: "/instructor/submissions",
    VIEW_SUBMISSION: "/instructor/submissions/:subId",
    GENERATE_QUESTIONS: "/instructor/generate-questions/:topicId",
    REPORTS: "/instructor/reports",
  },

  // Student routes
  STUDENT: {
    DASHBOARD: "/student/dashboard",
    SUBJECTS: "/student/subjects",
    SUBJECT_VIEW: "/student/subjects/:subjectId",
    ENROLL: "/student/enroll",
    MANUALS: "/student/manuals",
    ACTIVITIES: "/student/activities",
    ACTIVITY: "/student/activity/:topicId",
    ACTIVITY_PHASE: "/student/activity/:topicId/:phase",
    RESULTS: "/student/results",
  },
};

export const ROLE_HOME = {
  admin: ROUTES.ADMIN.DASHBOARD,
  super_admin: ROUTES.SUPER_ADMIN.DASHBOARD,
  instructor: ROUTES.INSTRUCTOR.DASHBOARD,
  student: ROUTES.STUDENT.DASHBOARD,
};

export function getHomeRouteForRole(role) {
  return ROLE_HOME[role] || ROUTES.LOGIN;
}

