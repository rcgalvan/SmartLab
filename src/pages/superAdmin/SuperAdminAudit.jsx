import { DB } from "../../dataLayer";
import AppIcon from "../../components/common/AppIcon";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { getSuperAdminSidebarItems } from "../../constants/sidebarConfig";

export default function SuperAdminAudit({ user, setPage, sidebar }) {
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

  const pendingCount = (DB.pendingAccounts || []).filter(p => p.status === "pending" || p.accountStatus === "pending").length;
  const defaultSidebar = sidebar || getSuperAdminSidebarItems(pendingCount);

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="history" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.SUPER_ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />
        <div className="ph">
          <h1>History</h1>
          <p>A record of approvals, rejections, and account security actions.</p>
        </div>
        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            {DB.auditLog.length === 0 ? (
              <div className="empty">
                <div className="ei"><AppIcon name="history" size={40} strokeWidth={1.6} /></div>
                <h3>No actions logged yet</h3>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DB.auditLog.map(a => (
                      <tr key={a.id}>
                        <td className="fw7">{a.actorName}</td>
                        <td><span className="badge b-purple">{a.action}</span></td>
                        <td className="ts tl">{a.target}</td>
                        <td className="txs tm">{new Date(a.at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

