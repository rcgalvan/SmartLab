export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  UNAUTHORIZED: "/unauthorized",
  NOT_FOUND: "/404",

  // Admin routes
  ADMIN: {
    DASHBOARD: "/admin/dashboard",
    SUBJECTS: "/admin/subjects",
    TOPICS: "/admin/topics",
  },

  // Super Admin routes
  SUPER_ADMIN: {
    DASHBOARD: "/super-admin/dashboard",
    PENDING: "/super-admin/pending",
    ACCOUNTS: "/super-admin/accounts",
    AUDIT: "/super-admin/audit",
  },

  // Instructor routes
  INSTRUCTOR: {
    DASHBOARD: "/instructor/dashboard",
    SUBJECTS: "/instructor/subjects",
    TOPICS: "/instructor/topics",
    MANUALS: "/instructor/manuals",
    SUBMISSIONS: "/instructor/submissions",
    VIEW_SUBMISSION: "/instructor/submissions/:subId",
    GENERATE_QUESTIONS: "/instructor/generate-questions/:topicId",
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

