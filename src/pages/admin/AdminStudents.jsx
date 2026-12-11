import { useState, useEffect } from "react";
import { DB, subscribeDB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import AccountsManagerTable from "../../components/common/AccountsManagerTable";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";
import { getAdminProgramScope, matchesProgramScope } from "../../utils/programScope";

export default function AdminStudents({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    return subscribeDB(() => forceUpdate((n) => n + 1));
  }, []);

  const sidebarItems = sidebar || ADMIN_SIDEBAR_ITEMS;

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.ADMIN.DASHBOARD);
      else if (target === "programs") router.navigate(ROUTES.ADMIN.PROGRAMS);
      else if (target === "instructors") router.navigate(ROUTES.ADMIN.INSTRUCTORS);
      else if (target === "subjects") router.navigate(ROUTES.ADMIN.SUBJECTS);
      else if (target === "section-checklist") router.navigate(ROUTES.ADMIN.SECTION_CHECKLIST);
      else if (target === "students") router.navigate(ROUTES.ADMIN.STUDENTS);
      else if (target === "topics") router.navigate(ROUTES.ADMIN.TOPICS);
      else if (target === "reports") router.navigate(ROUTES.ADMIN.REPORTS);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const programScope = getAdminProgramScope(user);
  const students = (DB.users || []).filter(
    (u) => u.role === "student" && matchesProgramScope(u, programScope)
  );

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="students" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={ROUTES.ADMIN.DASHBOARD}
          onBack={() => handleNav("dashboard")}
        />

        <AccountsManagerTable
          title="Student Accounts"
          breadcrumb="Admin / Student Accounts"
          users={students}
          actorName={user?.name || "Admin"}
          showProgramFilter={true}
          emptyMessage="No student accounts found."
          onUpdated={() => forceUpdate((n) => n + 1)}
        />
      </main>
    </div>
  );
}
