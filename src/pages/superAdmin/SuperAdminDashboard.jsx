import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB, subscribeDB, fetchUsers, deduplicateUsers } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import SuperAdminAccounts from "./SuperAdminAccounts";
import SuperAdminAudit from "./SuperAdminAudit";
import SuperAdminAcademicTerm from "./SuperAdminAcademicTerm";
import { roleBadge, roleLabel } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { getSuperAdminSidebarItems } from "../../constants/sidebarConfig";

export default function SuperAdminDashboard({ user, page = "dashboard", setPage }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    let mounted = true;
    const unsub = subscribeDB(() => {
      if (mounted) forceUpdate((n) => n + 1);
    });
    if (!DB.users || DB.users.length === 0) {
      fetchUsers()
        .then(() => {
          if (mounted) forceUpdate((n) => n + 1);
        })
        .catch(() => { });
    }
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.SUPER_ADMIN.DASHBOARD);
      else if (target === "accounts") router.navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
      else if (target === "academic-term") router.navigate(ROUTES.SUPER_ADMIN.ACADEMIC_TERM);
      else if (target === "reports") router.navigate(ROUTES.SUPER_ADMIN.REPORTS);
      else if (target === "history") router.navigate(ROUTES.SUPER_ADMIN.AUDIT);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const sidebarItems = getSuperAdminSidebarItems();

  if (page === "accounts") return <SuperAdminAccounts user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "academic-term") return <SuperAdminAcademicTerm user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "history") return <SuperAdminAudit user={user} setPage={handleNav} sidebar={sidebarItems} />;

  const allUsers = deduplicateUsers(DB.users || []);
  const admins = allUsers.filter((u) => u.role === "admin" || u.role === "super_admin");
  const instructors = allUsers.filter((u) => u.role === "instructor");
  const students = allUsers.filter((u) => u.role === "student");
  const recentAudit = (DB.auditLog || []).slice(0, 6);

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="dashboard" onNav={handleNav} />
      <main className="main fade-in">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              Super Admin Panel <AppIcon name="key" size={24} style={{ color: "#2D5F9F" }} />
            </h1>
            <p>System hierarchy management: Provision administrators and maintain full institutional audit oversight.</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => handleNav("accounts")}
            style={{ background: "#2D5F9F", borderColor: "#2D5F9F", borderRadius: 999, fontWeight: 700 }}
          >
            + Manage & Create Admins
          </button>
        </div>

        {/* Top Metric Cards */}
        <div className="stat-grid">
          {[
            ["shield", "si-amber", admins.length, "Total Admins", "accounts"],
            ["instructors", "si-green", instructors.length, "Total Instructors", "accounts"],
            ["students", "si-sky", students.length, "Total Students", "accounts"],
            ["subjects", "si-blue", (DB.subjects || []).length, "Total Subjects", "accounts"],
          ].map(([iconName, cls, v, l, navKey]) => (
            <div
              key={l}
              className="stat-card"
              onClick={() => handleNav(navKey)}
              style={{ cursor: "pointer" }}
            >
              <div className={"stat-icon " + cls}>
                <AppIcon name={iconName} size={22} strokeWidth={1.9} />
              </div>
              <div>
                <div className="sv">{v}</div>
                <div className="sl">{l}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 2-Column Overview: Registered Admins & Recent Activities */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
            gap: 16,
            alignItems: "stretch",
          }}
        >
          {/* Registered Admins Table */}
          <div className="card" style={{ display: "flex", flexDirection: "column", height: "100%", margin: 0 }}>
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>System Administrators ({admins.length})</h3>
              <button className="btn btn-outline btn-sm" onClick={() => handleNav("accounts")}>
                All Accounts →
              </button>
            </div>
            <div className="card-b" style={{ padding: 0, flex: 1 }}>
              {admins.length === 0 ? (
                <div className="empty" style={{ padding: 28 }}>
                  <div className="ei"><AppIcon name="shield" size={38} strokeWidth={1.6} /></div>
                  <h4>No Admins Registered</h4>
                  <p style={{ color: "#64748b", fontSize: "0.82rem" }}>Create your first administrator to delegate faculty management.</p>
                </div>
              ) : (
                <div className="tbl-wrap" style={{ overflowX: "hidden" }}>
                  <table style={{ tableLayout: "fixed", width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ width: "48%" }}>Admin</th>
                        <th style={{ width: "32%" }}>Position / Program</th>
                        <th style={{ width: "20%" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admins.slice(0, 6).map((a) => {
                        const isActive = a.isActive !== false && a.status !== "deactivated" && a.status !== "archived";
                        const posLabel = a.position || (a.role === "super_admin" ? "Super Admin" : "Admin");
                        const progLabel =
                          String(a.position || "").toLowerCase() === "dean"
                            ? "All Programs"
                            : a.programCode || a.department || "—";
                        return (
                          <tr key={a.id || a.uid}>
                            <td style={{ wordBreak: "break-word" }}>
                              <div className="fw7" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <AppIcon name="shield" size={14} style={{ color: "#2D5F9F", flexShrink: 0 }} />
                                <span>{a.name || a.fullName}</span>
                              </div>
                              <div style={{ fontSize: "0.76rem", color: "#64748b", marginTop: 2, wordBreak: "break-all" }}>
                                {a.email}
                              </div>
                            </td>
                            <td style={{ fontSize: "0.8rem", color: "#334155", wordBreak: "break-word" }}>
                              <div className="fw6">{posLabel}</div>
                              <div style={{ fontSize: "0.74rem", color: "#64748b" }}>{progLabel}</div>
                            </td>
                            <td>
                              <span className={"badge " + (isActive ? "b-green" : "b-gray")} style={{ fontSize: "0.72rem", whiteSpace: "nowrap" }}>
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Recent Audit Activities */}
          <div className="card" style={{ display: "flex", flexDirection: "column", height: "100%", margin: 0 }}>
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Recent Activity Audit</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => handleNav("history")}>
                View Full Logs →
              </button>
            </div>
            <div className="card-b" style={{ padding: 0, flex: 1 }}>
              {recentAudit.length === 0 ? (
                <div className="empty" style={{ padding: 28 }}>
                  <div className="ei"></div>
                  <h4>No Audit Logs Yet</h4>
                  <p style={{ color: "#64748b", fontSize: "0.82rem" }}>System events and account activities will be recorded here.</p>
                </div>
              ) : (
                <div className="tbl-wrap" style={{ overflowX: "hidden" }}>
                  <table style={{ tableLayout: "fixed", width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ width: "32%" }}>Action</th>
                        <th style={{ width: "20%" }}>Actor</th>
                        <th style={{ width: "32%" }}>Target</th>
                        <th style={{ width: "16%" }}>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAudit.map((log) => {
                        const dt = new Date(log.at || Date.now());
                        const timeStr = dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
                        return (
                          <tr key={log.id}>
                            <td className="fw7" style={{ fontSize: "0.82rem", wordBreak: "break-word" }}>{log.action}</td>
                            <td style={{ fontSize: "0.8rem", color: "#1e40af", wordBreak: "break-word" }}>{log.actorName}</td>
                            <td style={{ fontSize: "0.78rem", color: "#475569", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {log.target}
                            </td>
                            <td style={{ fontSize: "0.74rem", color: "#64748b", whiteSpace: "nowrap" }}>{timeStr}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
