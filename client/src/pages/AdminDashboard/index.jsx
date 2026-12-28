import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ShieldAlert, AlertOctagon } from "lucide-react";

import AdminStats from "./AdminStats";
import AdminTabs from "./AdminTabs";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
import UserTable from "./UserTable";
import SuspendedUsersTable from "./SuspendedUsersTable";
import PropertiesTable from "./PropertiesTable";
import AuditLogList from "./AuditLogList";
import PortfolioCharts from "@/components/charts/PortfolioCharts";
import API from "../../api";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [suspendedUsers, setSuspendedUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("analytics");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");
    try {
      const [st, us, su, pr, lg] = await Promise.all([
        API.get("/admin/stats"),
        API.get("/admin/users"),
        API.get("/admin/users/suspended"),
        API.get("/properties"),
        API.get("/admin/audit-logs"),
      ]);
      setStats(st.data.data);
      setUsers(us.data.data || []);
      setSuspendedUsers(su.data.data || []);
      setProperties(pr.data.data || []);
      setAuditLogs(lg.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't load the admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const refreshLogs = () =>
    API.get("/admin/audit-logs")
      .then(({ data }) => setAuditLogs(data.data || []))
      .catch(() => {});

  const run = async (fn, okMsg) => {
    try {
      await fn();
      toast.success(okMsg);
      refreshLogs();
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "That didn't work. Try again.");
      return false;
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (await run(() => API.put(`/admin/users/${userId}/role`, { role: newRole }), `Role changed to ${newRole}`))
      setUsers((list) => list.map((u) => (u._id === userId ? { ...u, role: newRole } : u)));
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Delete this account for good? This can't be undone.")) return;
    if (await run(() => API.delete(`/admin/users/${userId}`), "Account deleted")) setUsers((list) => list.filter((u) => u._id !== userId));
  };

  const handleSuspendUser = async (userId) => {
    const target = users.find((u) => u._id === userId);
    if (!target || !window.confirm(`Suspend ${target.name}? They are signed out straight away.`)) return;
    if (await run(() => API.put(`/admin/users/${userId}/suspend`), `${target.name} suspended`)) {
      setUsers((list) => list.filter((u) => u._id !== userId));
      setSuspendedUsers((list) => [...list, { ...target, suspended: true }]);
    }
  };

  const handleUnsuspendUser = async (userId) => {
    const target = suspendedUsers.find((u) => u._id === userId);
    if (!target) return;
    if (await run(() => API.put(`/admin/users/${userId}/unsuspend`), `${target.name} restored`)) {
      setSuspendedUsers((list) => list.filter((u) => u._id !== userId));
      setUsers((list) => [...list, { ...target, suspended: false }]);
    }
  };

  const handleForceLogoutAll = async () => {
    if (!window.confirm("Sign out every other user on every device? You stay signed in.")) return;
    await run(() => API.post("/admin/force-logout-all"), "Everyone else has been signed out");
  };

  const handleDeleteProperty = async (propertyId) => {
    if (!window.confirm("Delete this listing for good?")) return;
    if (await run(() => API.delete(`/properties/${propertyId}`), "Listing deleted")) setProperties((list) => list.filter((p) => p._id !== propertyId));
  };

  const totalListings = properties.length;
  const totalListingValue = properties.reduce(
    (sum, p) => sum + (Number(p.price) || 0),
    0
  );

  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={fetchDashboardData} />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldAlert className="h-7 w-7 text-primary" />
            System Administration
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Users, roles, listings, collections and the audit trail
          </p>
        </div>

        <button
          onClick={handleForceLogoutAll}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-md border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive hover:text-white shrink-0"
          aria-label="Force logout all active users"
        >
          <AlertOctagon className="h-4 w-4" />
          Sign everyone out
        </button>
      </div>

      {/* Stats Cards */}
      <AdminStats
        stats={stats}
        totalListings={totalListings}
        totalListingValue={totalListingValue}
        suspendedCount={suspendedUsers.length}
      />

      {/* Tabs Bar */}
      <AdminTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={{
          analytics: "Graphs",
          users: users.length,
          suspended: suspendedUsers.length,
          properties: properties.length,
          audit: auditLogs.length,
        }}
      />

      {/* Animated Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === "analytics" && (
            <div className="space-y-6">
              <PortfolioCharts />
            </div>
          )}

          {activeTab === "users" && (
            <UserTable
              users={users}
              onRoleChange={handleRoleChange}
              onSuspend={handleSuspendUser}
              onDelete={handleDeleteUser}
              formatDateTime={formatDateTime}
            />
          )}

          {activeTab === "suspended" && (
            <SuspendedUsersTable
              suspendedUsers={suspendedUsers}
              onUnsuspend={handleUnsuspendUser}
              formatDateTime={formatDateTime}
            />
          )}

          {activeTab === "properties" && (
            <PropertiesTable
              properties={properties}
              onDelete={handleDeleteProperty}
              formatDateTime={formatDateTime}
            />
          )}

          {activeTab === "audit" && (
            <AuditLogList
              auditLogs={auditLogs}
              formatDateTime={formatDateTime}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};

// Helper function
const formatDateTime = (isoString) => {
  if (!isoString) return "N/A";
  const d = new Date(isoString);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default AdminDashboard;