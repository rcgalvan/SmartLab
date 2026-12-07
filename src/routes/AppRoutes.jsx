import { useMemo, useCallback, useState, useEffect, lazy, Suspense } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "../hooks/useRouter";
import { matchPath, Navigate } from "../contexts/RouterContext";
import { ROUTES, getHomeRouteForRole } from "./routeConfig";
import RoleBasedRoute from "./RoleBasedRoute";
import ProtectedRoute from "./ProtectedRoute";
import PortalErrorBoundary from "../components/common/PortalErrorBoundary";
import Spinner from "../components/common/Spinner";
import { logoutSession, subscribeDB, getSelectedSchoolYear, DB } from "../dataLayer";
import {
  STUDENT_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
  ADMIN_SIDEBAR_ITEMS,
  getSuperAdminSidebarItems,
} from "../constants/sidebarConfig";

// Landing page (lazy)
const LandingPage = lazy(() => import("../pages/LandingPage"));

// Auth pages (lazy)
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const SignupPage = lazy(() => import("../pages/auth/SignupPage"));

// Error pages (lazy)
const UnauthorizedPage = lazy(() => import("../pages/errors/UnauthorizedPage"));
const NotFoundPage = lazy(() => import("../pages/errors/NotFoundPage"));

// Reports page (lazy)
const AcademicReportsPage = lazy(() => import("../pages/reports/AcademicReportsPage"));

// Admin pages (lazy)
const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminInstructors = lazy(() => import("../pages/admin/AdminInstructors"));
const AdminStudents = lazy(() => import("../pages/admin/AdminStudents"));
const AdminSubjects = lazy(() => import("../pages/admin/AdminSubjects"));
const AdminSectionChecklist = lazy(() => import("../pages/admin/AdminSectionChecklist"));
const AdminTopics = lazy(() => import("../pages/admin/AdminTopics"));

// Super Admin pages (lazy)
const SuperAdminDashboard = lazy(() => import("../pages/superAdmin/SuperAdminDashboard"));
const SuperAdminAccounts = lazy(() => import("../pages/superAdmin/SuperAdminAccounts"));
const SuperAdminAcademicTerm = lazy(() => import("../pages/superAdmin/SuperAdminAcademicTerm"));
const SuperAdminAudit = lazy(() => import("../pages/superAdmin/SuperAdminAudit"));

// Instructor pages (lazy)
const InstructorDashboard = lazy(() => import("../pages/instructor/InstructorDashboard"));
const InstructorSubjects = lazy(() => import("../pages/instructor/InstructorSubjects"));
const InstructorTopics = lazy(() => import("../pages/instructor/InstructorTopics"));
const InstructorManuals = lazy(() => import("../components/InstructorManuals"));
const ImportClassList = lazy(() => import("../pages/instructor/ImportClassList"));
const ClassListHistory = lazy(() => import("../pages/instructor/ClassListHistory"));
const InstructorStudents = lazy(() => import("../pages/instructor/InstructorStudents"));
const InstructorSubmissions = lazy(() => import("../pages/instructor/InstructorSubmissions"));
const ViewSubmission = lazy(() => import("../pages/instructor/ViewSubmission"));
const GenerateQuestions = lazy(() => import("../pages/instructor/GenerateQuestions"));

// Student pages (lazy)
const StudentDashboard = lazy(() => import("../pages/student/StudentDashboard"));
const StudentSubjectView = lazy(() => import("../pages/student/StudentSubjectView"));
const StudentEnroll = lazy(() => import("../pages/student/StudentEnroll"));
const StudentActivities = lazy(() => import("../pages/student/StudentActivities"));
const LabActivity = lazy(() => import("../pages/student/LabActivity"));
const StudentResults = lazy(() => import("../pages/student/StudentResults"));
const StudentManualsView = lazy(() => import("../components/StudentManualsView"));

export default function AppRoutes() {
  const { user, authLoading, logout } = useAuth();
  const { pathname, navigate } = useRouter();
  const [, forceUpdate] = useState(0);

  // Subscribe to real-time Firestore database updates across browser tabs
  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  // Unified backward-compatible navigation handler for all child pages
  const handleSetPage = useCallback(
    (target) => {
      if (!target) return;
      if (typeof target === "string" && target.startsWith("/")) {
        navigate(target);
        return;
      }

      const role = user?.role;
      if (target === "logout") {
        if (logout) logout();
        else logoutSession();
        navigate(ROUTES.LOGIN);
        return;
      }

      if (target === "dashboard") {
        navigate(getHomeRouteForRole(role));
        return;
      }

      // Admin & Super Admin routes
      if (target === "accounts") {
        navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
        return;
      }
      if (target === "academic-term") {
        navigate(ROUTES.SUPER_ADMIN.ACADEMIC_TERM);
        return;
      }
      if (target === "history") {
        navigate(ROUTES.SUPER_ADMIN.AUDIT);
        return;
      }
      if (target === "section-checklist") {
        navigate(ROUTES.ADMIN.SECTION_CHECKLIST);
        return;
      }
      if (target === "instructors") {
        navigate(ROUTES.ADMIN.INSTRUCTORS);
        return;
      }
      if (target === "students") {
        navigate(role === "admin" ? ROUTES.ADMIN.STUDENTS : ROUTES.INSTRUCTOR.STUDENTS);
        return;
      }
      if (target === "import-classlist") {
        navigate(ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST);
        return;
      }
      if (target === "import-history") {
        navigate(ROUTES.INSTRUCTOR.IMPORT_HISTORY);
        return;
      }

      // Subjects routes by role
      if (target === "subjects") {
        if (role === "student") navigate(ROUTES.STUDENT.SUBJECTS);
        else if (role === "admin") navigate(ROUTES.ADMIN.SUBJECTS);
        else navigate(ROUTES.INSTRUCTOR.SUBJECTS);
        return;
      }
      if (target === "topics") {
        navigate(role === "admin" ? ROUTES.ADMIN.TOPICS : ROUTES.INSTRUCTOR.TOPICS);
        return;
      }
      if (target === "manuals" || target.startsWith("manual:")) {
        navigate(role === "student" ? ROUTES.STUDENT.MANUALS : ROUTES.INSTRUCTOR.MANUALS);
        return;
      }
      if (target === "reports") {
        if (role === "super_admin") navigate(ROUTES.SUPER_ADMIN.REPORTS);
        else if (role === "admin") navigate(ROUTES.ADMIN.REPORTS);
        else navigate(ROUTES.INSTRUCTOR.REPORTS);
        return;
      }
      if (target === "submissions") {
        navigate(ROUTES.INSTRUCTOR.SUBMISSIONS);
        return;
      }
      if (target.startsWith("generate:")) {
        const id = target.split(":")[1];
        navigate(ROUTES.INSTRUCTOR.GENERATE_QUESTIONS.replace(":topicId", id));
        return;
      }
      if (target.startsWith("view_sub:")) {
        const id = target.replace("view_sub:", "");
        navigate(ROUTES.INSTRUCTOR.VIEW_SUBMISSION.replace(":subId", id));
        return;
      }

      // Student routes
      if (target === "enroll") {
        navigate(ROUTES.STUDENT.ENROLL);
        return;
      }
      if (target === "activities") {
        navigate(ROUTES.STUDENT.ACTIVITIES);
        return;
      }
      if (target === "results") {
        navigate(ROUTES.STUDENT.RESULTS);
        return;
      }
      if (target.startsWith("subject:")) {
        const id = target.split(":")[1];
        navigate(ROUTES.STUDENT.SUBJECT_VIEW.replace(":subjectId", id));
        return;
      }
      if (target.startsWith("lab:")) {
        const parts = target.split(":");
        const topicId = parts[1];
        const phase = parts[2] || "prelab";
        navigate(ROUTES.STUDENT.ACTIVITY_PHASE.replace(":topicId", topicId).replace(":phase", phase));
        return;
      }

      navigate(target);
    },
    [user, logout, navigate]
  );

  if (authLoading) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          alignItems: "center",
          justifyContent: "center",
          background: "#F8FAFC",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <Spinner dark />
        <span style={{ fontSize: ".9rem", color: "var(--t2)", fontWeight: 600 }}>
          Loading SmartLab...
        </span>
      </div>
    );
  }

  // 1. Root route - Landing page
  if (pathname === ROUTES.HOME) {
    return <LandingPage />;
  }

  // 2. Auth routes (redirect logged-in users away from login/signup)
  if (pathname === ROUTES.LOGIN) {
    if (user) {
      return <Navigate to={getHomeRouteForRole(user.role)} replace />;
    }
    return (
      <LoginPage
        onLogin={(u) => navigate(getHomeRouteForRole(u.role))}
        goSignup={() => navigate(ROUTES.SIGNUP)}
      />
    );
  }

  if (pathname === ROUTES.SIGNUP) {
    if (user) {
      return <Navigate to={getHomeRouteForRole(user.role)} replace />;
    }
    return <SignupPage goLogin={() => navigate(ROUTES.LOGIN)} />;
  }

  // 3. Error routes
  if (pathname === ROUTES.UNAUTHORIZED) {
    return <UnauthorizedPage />;
  }
  if (pathname === ROUTES.NOT_FOUND) {
    return <NotFoundPage />;
  }

  const superAdminSidebar = getSuperAdminSidebarItems();

  // 4. Admin routes
  if (pathname === ROUTES.ADMIN.DASHBOARD) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <PortalErrorBoundary>
          <AdminDashboard user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
        </PortalErrorBoundary>
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.INSTRUCTORS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <PortalErrorBoundary>
          <AdminInstructors user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
        </PortalErrorBoundary>
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.STUDENTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <PortalErrorBoundary>
          <AdminStudents user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
        </PortalErrorBoundary>
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.SUBJECTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <PortalErrorBoundary>
          <AdminSubjects user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
        </PortalErrorBoundary>
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.SECTION_CHECKLIST) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <PortalErrorBoundary>
          <AdminSectionChecklist user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
        </PortalErrorBoundary>
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.TOPICS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AdminTopics user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.REPORTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AcademicReportsPage user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }

  // 5. Super Admin routes
  if (pathname === ROUTES.SUPER_ADMIN.DASHBOARD) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminDashboard user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.SUPER_ADMIN.ACCOUNTS) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminAccounts user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.SUPER_ADMIN.ACADEMIC_TERM) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminAcademicTerm user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.SUPER_ADMIN.AUDIT) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminAudit user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.SUPER_ADMIN.REPORTS) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <AcademicReportsPage user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }

  // 6. Instructor routes
  if (pathname === ROUTES.INSTRUCTOR.DASHBOARD) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorDashboard user={user} setPage={handleSetPage} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <ImportClassList user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.IMPORT_HISTORY) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <ClassListHistory user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.STUDENTS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorStudents user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.SUBJECTS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorSubjects user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.TOPICS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorTopics user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.MANUALS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorManuals user={user} page="manuals" setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.SUBMISSIONS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <InstructorSubmissions user={user} setPage={handleSetPage} selectedSchoolYear={getSelectedSchoolYear()} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.INSTRUCTOR.REPORTS) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <AcademicReportsPage user={user} setPage={handleSetPage} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }

  // Parameterized Instructor routes
  const matchViewSub = matchPath(ROUTES.INSTRUCTOR.VIEW_SUBMISSION, pathname);
  if (matchViewSub.match) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <ViewSubmission user={user} subId={matchViewSub.params.subId} setPage={handleSetPage} sidebar={INSTRUCTOR_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }

  const matchGenQuestions = matchPath(ROUTES.INSTRUCTOR.GENERATE_QUESTIONS, pathname);
  if (matchGenQuestions.match) {
    return (
      <RoleBasedRoute allowedRoles={["instructor", "super_admin"]}>
        <GenerateQuestions
          user={user}
          topicId={matchGenQuestions.params.topicId}
          setPage={handleSetPage}
          sidebar={INSTRUCTOR_SIDEBAR_ITEMS}
        />
      </RoleBasedRoute>
    );
  }

  // 7. Student routes
  if (pathname === ROUTES.STUDENT.DASHBOARD || pathname === ROUTES.STUDENT.SUBJECTS) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentDashboard
          user={user}
          page={pathname === ROUTES.STUDENT.SUBJECTS ? "subjects" : "dashboard"}
          setPage={handleSetPage}
          sidebar={STUDENT_SIDEBAR_ITEMS}
        />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.STUDENT.ENROLL) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentEnroll user={user} setPage={handleSetPage} sidebar={STUDENT_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.STUDENT.MANUALS) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentManualsView user={user} setPage={handleSetPage} sidebar={STUDENT_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.STUDENT.ACTIVITIES) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentActivities user={user} setPage={handleSetPage} sidebar={STUDENT_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.STUDENT.RESULTS) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentResults user={user} setPage={handleSetPage} sidebar={STUDENT_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }

  // Parameterized Student routes
  const matchSubjectView = matchPath(ROUTES.STUDENT.SUBJECT_VIEW, pathname);
  if (matchSubjectView.match) {
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <StudentSubjectView
          user={user}
          subjectId={matchSubjectView.params.subjectId}
          setPage={handleSetPage}
          sidebar={STUDENT_SIDEBAR_ITEMS}
        />
      </RoleBasedRoute>
    );
  }

  const matchActivityPhase = matchPath(ROUTES.STUDENT.ACTIVITY_PHASE, pathname);
  if (matchActivityPhase.match) {
    const tId = isNaN(Number(matchActivityPhase.params.topicId))
      ? matchActivityPhase.params.topicId
      : Number(matchActivityPhase.params.topicId);
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <LabActivity
          user={user}
          topicId={tId}
          initialPhase={matchActivityPhase.params.phase || "prelab"}
          setPage={handleSetPage}
          sidebar={STUDENT_SIDEBAR_ITEMS}
        />
      </RoleBasedRoute>
    );
  }

  const matchActivity = matchPath(ROUTES.STUDENT.ACTIVITY, pathname);
  if (matchActivity.match) {
    const tId = isNaN(Number(matchActivity.params.topicId))
      ? matchActivity.params.topicId
      : Number(matchActivity.params.topicId);
    return (
      <RoleBasedRoute allowedRoles={["student", "super_admin"]}>
        <LabActivity user={user} topicId={tId} initialPhase="prelab" setPage={handleSetPage} sidebar={STUDENT_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }

  // 8. 404 fallback
  return <NotFoundPage />;
}

