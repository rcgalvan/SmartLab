import { DB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import SuperAdminPending from "./SuperAdminPending";
import SuperAdminAccounts from "./SuperAdminAccounts";
import SuperAdminAudit from "./SuperAdminAudit";
import { roleBadge, roleLabel } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function SuperAdminDashboard({ user, page = "dashboard", setPage }) {
  const router = useRouter();

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.SUPER_ADMIN.DASHBOARD);
      else if (target === "pending") router.navigate(ROUTES.SUPER_ADMIN.PENDING);
      else if (target === "accounts") router.navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
      else if (target === "history") router.navigate(ROUTES.SUPER_ADMIN.AUDIT);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const sidebarItems = [
    {
      label: null,
      items: [
        { key: "dashboard", icon: "🏠", label: "Dashboard" },
        {
          key: "pending",
          icon: "⏰",
          label: "Pending Approvals",
          count: DB.pendingAccounts.filter(p => p.status === "pending").length,
        },
        { key: "accounts", icon: "👥", label: "Account Management" },
      ],
    },
    {
      label: "System",
      items: [
        { key: "history", icon: "📜", label: "History" },
        { key: "logout", icon: "🚪", label: "Logout" },
      ],
    },
  ];

  if (page === "pending") return <SuperAdminPending user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "accounts") return <SuperAdminAccounts user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "history") return <SuperAdminAudit user={user} setPage={handleNav} sidebar={sidebarItems} />;

  const activeUsers = DB.users.filter(u => u.status === "active").length;
  const instructors = DB.users.filter(u => u.role === "instructor").length;
  const students = DB.users.filter(u => u.role === "student").length;
  const admins = DB.users.filter(u => u.role === "admin").length;
  const pendingCount = DB.pendingAccounts.filter(p => p.status === "pending").length;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="dashboard" onNav={handleNav} />
      <main className="main fade-in">
        <div className="ph">
          <h1>Super Admin Panel 🔑</h1>
          <p>Full system oversight — users, content, and platform security.</p>
        </div>
        {pendingCount > 0 && (
          <div className="alert al-warn">
            ⏰ {pendingCount} account{pendingCount > 1 ? "s" : ""} waiting for your approval.{" "}
            <a onClick={() => handleNav("pending")} style={{ cursor: "pointer", fontWeight: 600 }}>
              Review Now →
            </a>
          </div>
        )}
        <div className="stat-grid">
          {[
            ["👥", "si-blue", activeUsers, "Active Users"],
            ["👨‍🏫", "si-green", instructors, "Instructors"],
            ["🎓", "si-sky", students, "Students"],
            ["🛡️", "si-amber", admins, "Admins"],
            ["⏰", "si-red", pendingCount, "Pending Approvals"],
          ].map(([ic, cls, v, l]) => (
            <div key={l} className="stat-card">
              <div className={"stat-icon " + cls}>{ic}</div>
              <div>
                <div className="sv">{v}</div>
                <div className="sl">{l}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="stat-grid">
          {[
            ["📋", "si-blue", DB.subjects.length, "Subjects"],
            ["🧪", "si-green", DB.topics.length, "Lab Topics"],
            ["❓", "si-sky", DB.questions.length, "Questions"],
            ["📨", "si-amber", DB.submissions.length, "Submissions"],
          ].map(([ic, cls, v, l]) => (
            <div key={l} className="stat-card">
              <div className={"stat-icon " + cls}>{ic}</div>
              <div>
                <div className="sv">{v}</div>
                <div className="sl">{l}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid2">
          <div className="card">
            <div className="card-h">
              <h3 style={{ margin: 0 }}>Recent Active Users</h3>
              <button className="btn btn-primary btn-sm" onClick={() => handleNav("accounts")}>
                Manage Accounts
              </button>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DB.users.slice(0, 5).map(u => (
                      <tr key={u.id}>
                        <td className="fw7">{u.name}</td>
                        <td><span className={"badge " + roleBadge[u.role]}>{roleLabel[u.role]}</span></td>
                        <td>
                          <span className={"badge " + (u.status === "active" ? "b-green" : "b-gray")}>
                            {u.status === "active" ? "● Active" : u.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-h">
              <h3 style={{ margin: 0 }}>Recent Subjects</h3>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject</th>
                      <th>Instructor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DB.subjects.slice(0, 5).map(s => {
                      const instr = DB.users.find(u => u.id === s.instructorId);
                      return (
                        <tr key={s.id}>
                          <td><span className="badge b-blue">{s.code}</span></td>
                          <td className="fw7">{s.name}</td>
                          <td>{instr ? instr.name : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

