import { useMemo, useCallback, useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "../hooks/useRouter";
import { matchPath, Navigate } from "../contexts/RouterContext";
import { ROUTES, getHomeRouteForRole } from "./routeConfig";
import RoleBasedRoute from "./RoleBasedRoute";
import ProtectedRoute from "./ProtectedRoute";
import Spinner from "../components/common/Spinner";
import { logoutSession, subscribeDB, getSelectedSchoolYear, DB } from "../dataLayer";
import {
  STUDENT_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
  ADMIN_SIDEBAR_ITEMS,
  getSuperAdminSidebarItems,
} from "../constants/sidebarConfig";

// Landing page
import LandingPage from "../pages/LandingPage";

// Auth pages
import LoginPage from "../pages/auth/LoginPage";
import SignupPage from "../pages/auth/SignupPage";

// Error pages
import UnauthorizedPage from "../pages/errors/UnauthorizedPage";
import NotFoundPage from "../pages/errors/NotFoundPage";

// Admin pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminInstructors from "../pages/admin/AdminInstructors";
import AdminStudents from "../pages/admin/AdminStudents";
import AdminSubjects from "../pages/admin/AdminSubjects";
import AdminTopics from "../pages/admin/AdminTopics";

// Super Admin pages
import SuperAdminDashboard from "../pages/superAdmin/SuperAdminDashboard";
import SuperAdminPending from "../pages/superAdmin/SuperAdminPending";
import SuperAdminAccounts from "../pages/superAdmin/SuperAdminAccounts";
import SuperAdminAudit from "../pages/superAdmin/SuperAdminAudit";

// Instructor pages
import InstructorDashboard from "../pages/instructor/InstructorDashboard";
import InstructorSubjects from "../pages/instructor/InstructorSubjects";
import InstructorTopics from "../pages/instructor/InstructorTopics";
import InstructorManuals from "../components/InstructorManuals";
import ImportClassList from "../pages/instructor/ImportClassList";
import ClassListHistory from "../pages/instructor/ClassListHistory";
import InstructorStudents from "../pages/instructor/InstructorStudents";
import InstructorSubmissions from "../pages/instructor/InstructorSubmissions";
import ViewSubmission from "../pages/instructor/ViewSubmission";
import GenerateQuestions from "../pages/instructor/GenerateQuestions";

// Student pages
import StudentDashboard from "../pages/student/StudentDashboard";
import StudentSubjectView from "../pages/student/StudentSubjectView";
import StudentEnroll from "../pages/student/StudentEnroll";
import StudentActivities from "../pages/student/StudentActivities";
import LabActivity from "../pages/student/LabActivity";
import StudentResults from "../pages/student/StudentResults";
import StudentManualsView from "../components/StudentManualsView";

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
      if (target === "pending") {
        navigate(ROUTES.SUPER_ADMIN.PENDING);
        return;
      }
      if (target === "accounts") {
        navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
        return;
      }
      if (target === "history") {
        navigate(ROUTES.SUPER_ADMIN.AUDIT);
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
      if (target === "imports") {
        navigate(ROUTES.ADMIN.IMPORTS);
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

  const pendingCount = (DB.pendingAccounts || []).filter((p) => p.status === "pending" || p.accountStatus === "pending").length;
  const superAdminSidebar = getSuperAdminSidebarItems(pendingCount);

  // 4. Admin routes
  if (pathname === ROUTES.ADMIN.DASHBOARD) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AdminDashboard user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.INSTRUCTORS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AdminInstructors user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.STUDENTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AdminStudents user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.IMPORTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <ClassListHistory user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.ADMIN.SUBJECTS) {
    return (
      <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
        <AdminSubjects user={user} setPage={handleSetPage} sidebar={ADMIN_SIDEBAR_ITEMS} />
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

  // 5. Super Admin routes
  if (pathname === ROUTES.SUPER_ADMIN.DASHBOARD) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminDashboard user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
      </RoleBasedRoute>
    );
  }
  if (pathname === ROUTES.SUPER_ADMIN.PENDING) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminPending user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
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
  if (pathname === ROUTES.SUPER_ADMIN.AUDIT) {
    return (
      <RoleBasedRoute allowedRoles={["super_admin"]}>
        <SuperAdminAudit user={user} setPage={handleSetPage} sidebar={superAdminSidebar} />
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
          topicId={Number(matchGenQuestions.params.topicId)}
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

