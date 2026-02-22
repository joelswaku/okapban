// src/pages/AdminDashboard.jsx
import React, { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore.js"; // your auth store
import { useAdminStore } from "../store/adminStore.js"; // the admin store we built
import AdminLayout from "../components/AdminLayout.jsx";

// ---------- Small reusable UI pieces ----------
const StatPill = ({ label, value, sub }) => (
  <div className="bg-white/80 backdrop-blur rounded-xl px-4 py-3 shadow-sm flex flex-col">
    <div className="text-[11px] uppercase tracking-wide text-gray-500">
      {label}
    </div>
    <div className="text-lg font-semibold text-gray-900">{value}</div>
    {sub && <div className="text-[11px] text-gray-400 mt-0.5">{sub}</div>}
  </div>
);

const WidgetCard = ({ title, actions, children, right }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
    <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {title}
      </div>
      <div className="flex items-center gap-2 text-xs text-blue-500">
        {actions}
        {right}
      </div>
    </div>
    <div className="p-4 text-xs text-gray-700">{children}</div>
  </div>
);

const Amount = ({ value }) => (
  <span
    className={
      value >= 0
        ? "text-emerald-600 font-semibold"
        : "text-red-500 font-semibold"
    }
  >
    {value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2)}
  </span>
);

// ---------- Role helpers ----------
const roleDisplay = (role, employeeRole) => {
  if (role === "admin") return "Admin";
  if (employeeRole === "teller") return "Teller";
  if (employeeRole === "manager") return "Branch Manager";
  if (employeeRole === "support") return "Support";
  return role || "Staff";
};

const overviewTitle = (role, employeeRole) => {
  if (role === "admin") return "Platform Overview";
  if (employeeRole === "manager") return "Branch Overview";
  if (employeeRole === "teller") return "Teller Console";
  if (employeeRole === "support") return "Support Console";
  return "Overview";
};

// ---------- Main ----------
function DashboardContent() {
  const navigate = useNavigate();
  const { user } = useBankAuthStore();
  const {
    dashboardStats,
    fetchDashboardStats,
    fetchUsers,
    fetchLoginEvents,
    users,
    loginEvents,
    loadingStats,
    loadingUsers,
    loadingEvents,
    error,
  } = useAdminStore();

  // load data on mount
  useEffect(() => {
    fetchDashboardStats();
    fetchUsers({ limit: 5 });
    fetchLoginEvents({ limit: 5 });
  }, [fetchDashboardStats, fetchUsers, fetchLoginEvents]);

  const summary = dashboardStats?.summary || {};
  const favoriteAccounts = dashboardStats?.favoriteAccounts || [];
  const recentTransactions = dashboardStats?.recentTransactions || [];
  const kycQueue = dashboardStats?.kycQueue || [];
  const transactionRatio = dashboardStats?.transactionRatio || null;

  const mainRole = user?.role;
  const employeeRole = user?.employeeRole; // backend should send this for employees

  const overviewLabel = overviewTitle(mainRole, employeeRole);

  // simple computed text for ratio widget
  const ratioText = useMemo(() => {
    if (!transactionRatio) return "No data yet";
    const total =
      (transactionRatio.income || 0) + (transactionRatio.expenses || 0);
    if (!total) return "No data yet";
    const incomePct = Math.round(
      ((transactionRatio.income || 0) / total) * 100
    );
    return `Income ${incomePct}% • Expenses ${100 - incomePct}%`;
  }, [transactionRatio]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900">
            {overviewLabel}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Signed in as{" "}
            <span className="font-medium text-gray-800">{user?.email}</span> •
            Role:{" "}
            <span className="text-blue-600">
              {roleDisplay(mainRole, employeeRole)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          {loadingStats && <span>Refreshing stats…</span>}
          {loadingUsers && <span>Loading users…</span>}
          {loadingEvents && <span>Loading security…</span>}
        </div>
      </div>

      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {/* 3-column layout like screenshot */}
      <div className="grid grid-cols-1 xl:grid-cols-[280px_minmax(0,1.5fr)_300px] gap-5">
        {/* LEFT COLUMN – Accounts & KPIs */}
        <div className="space-y-4">
          <WidgetCard title="Favorite Accounts">
            {favoriteAccounts.length === 0 && (
              <div className="text-gray-400 text-xs">
                No accounts found. Connect some key branch accounts.
              </div>
            )}

            <div className="space-y-3">
              {favoriteAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-blue-50 rounded-xl px-3 py-2 text-xs flex flex-col gap-0.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-blue-800">
                      {acc.label || "Account"}
                    </span>
                    <span className="text-[10px] uppercase text-blue-500">
                      {acc.currency || "USD"}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {acc.accountNumber}
                  </div>
                  <div className="flex justify-between mt-1.5">
                    <div className="text-[11px] text-gray-500">Available</div>
                    <div className="font-semibold text-gray-900">
                      ${Number(acc.available || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-gray-500">
                    <span>Reserved</span>
                    <span>${Number(acc.reserved || 0).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>

          <WidgetCard title="Key Indicators">
            <div className="grid grid-cols-1 gap-2">
              <StatPill
                label="Total customers"
                value={Number(summary.totalCustomers || 0).toLocaleString()}
              />
              <StatPill
                label="Total accounts"
                value={Number(summary.totalAccounts || 0).toLocaleString()}
              />
              <StatPill
                label="Total balance"
                value={`$${Number(
                  summary.totalBalanceUSD || 0
                ).toLocaleString()}`}
              />
              <StatPill
                label="Pending KYC"
                value={Number(summary.pendingKycCount || 0).toLocaleString()}
                sub="Awaiting document review"
              />
            </div>
          </WidgetCard>
        </div>

        {/* CENTER COLUMN – Main view (recent transactions, KYC queue) */}
        <div className="space-y-4">
          {/* Today card */}
          <WidgetCard
            title="Today"
            actions={
              <span className="text-gray-400">
                {new Date().toLocaleDateString()}
              </span>
            }
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <StatPill
                label="Transactions today"
                value={Number(
                  summary.todayTransactionsCount || 0
                ).toLocaleString()}
              />
              <StatPill
                label="Volume today"
                value={`$${Number(
                  summary.todayVolumeUSD || 0
                ).toLocaleString()}`}
              />
              <StatPill
                label="Locked accounts"
                value={Number(summary.lockedUsersCount || 0).toLocaleString()}
                sub="Due to failed logins"
              />
              <StatPill
                label="Online users"
                value={Number(summary.onlineUsersCount || 0).toLocaleString()}
                sub="Last 15 min"
              />
            </div>
          </WidgetCard>

          {/* Recent transactions */}
          <WidgetCard
            title="Recent Transactions"
            actions={
              <button
                className="text-blue-500 hover:underline"
                onClick={() => navigate("/admin/transactions")}
              >
                View all
              </button>
            }
          >
            {recentTransactions.length === 0 ? (
              <div className="text-gray-400 text-xs">No transactions found.</div>
            ) : (
              <div className="space-y-2">
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between text-[11px] border-b border-gray-100 last:border-0 pb-1.5"
                  >
                    <div>
                      <div className="font-medium text-gray-800">
                        {tx.customerName ||
                          tx.customerNumber ||
                          "Customer"}
                      </div>
                      <div className="text-gray-400">
                        {tx.description || "Transaction"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-gray-400">
                        {new Date(tx.createdAt || tx.date).toLocaleString()}
                      </div>
                      <Amount value={Number(tx.amount || 0)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>

          {/* KYC / verification queue */}
          <WidgetCard
            title="KYC Queue"
            actions={
              <button
                className="text-blue-500 hover:underline"
                onClick={() => navigate("/admin/kyc")}
              >
                View KYC center
              </button>
            }
          >
            {kycQueue.length === 0 ? (
              <div className="text-gray-400 text-xs">
                No pending KYC cases 🎉
              </div>
            ) : (
              <div className="space-y-2">
                {kycQueue.map((k) => (
                  <div
                    key={k.customerId}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <div>
                      <div className="font-medium text-gray-800">{k.name}</div>
                      <div className="text-gray-400">
                        {k.customerNumber} • {k.kycStatus || k.status}
                      </div>
                    </div>
                    <div className="text-right text-gray-400">
                      {new Date(k.submittedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
        </div>

        {/* RIGHT COLUMN – Security & ratio */}
        <div className="space-y-4">
          {/* Staff roles */}
          <WidgetCard
            title="Staff Roles"
            actions={
              <button
                className="text-blue-500 hover:underline"
                onClick={() => navigate("/admin/staff")}
              >
                View all
              </button>
            }
          >
            {users.length === 0 ? (
              <div className="text-gray-400 text-xs">No staff records.</div>
            ) : (
              <div className="space-y-2 text-[11px]">
                {users.slice(0, 4).map((u) => (
                  <div
                    key={u.id}
                    className="flex justify-between items-center border-b border-gray-100 last:border-0 pb-1.5"
                  >
                    <div>
                      <div className="font-medium text-gray-800">
                        {u.email}
                      </div>
                      <div className="text-gray-400">
                        {u.employeeRole || u.role}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] ${
                        u.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {u.isActive ? "Active" : "Disabled"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>

          {/* Security / login events */}
          <WidgetCard
            title="Security Activity"
            actions={
              <button
                className="text-blue-500 hover:underline"
                onClick={() => navigate("/admin/security")}
              >
                View all
              </button>
            }
          >
            {loginEvents.length === 0 ? (
              <div className="text-gray-400 text-xs">No login events yet.</div>
            ) : (
              <div className="space-y-2 text-[11px]">
                {loginEvents.slice(0, 5).map((e) => (
                  <div
                    key={e.id}
                    className="flex justify-between items-center"
                  >
                    <div>
                      <div className="font-medium text-gray-800">
                        {e.userEmail || e.email || `User #${e.userId}`}
                      </div>
                      <div className="text-gray-400">
                        {new Date(e.createdAt).toLocaleTimeString()} •{" "}
                        {e.ipAddress}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-[10px] font-semibold ${
                          e.isSuccessful
                            ? "text-emerald-600"
                            : "text-red-500"
                        }`}
                      >
                        {e.isSuccessful ? "Success" : "Failed"}
                      </div>
                      {e.suspiciousReason && (
                        <div className="text-[10px] text-amber-500">
                          {e.suspiciousReason}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>

          {/* Transaction ratio widget */}
          <WidgetCard title="Transaction Ratio">
            {transactionRatio ? (
              <div className="text-[11px]">
                <div className="flex justify-between mb-2">
                  <div className="text-gray-500">Income</div>
                  <div className="text-emerald-600 font-semibold">
                    ${Number(transactionRatio.income || 0).toLocaleString()}
                  </div>
                </div>
                <div className="flex justify-between mb-2">
                  <div className="text-gray-500">Expenses</div>
                  <div className="text-red-500 font-semibold">
                    ${Number(transactionRatio.expenses || 0).toLocaleString()}
                  </div>
                </div>
                <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{
                      width: `${
                        transactionRatio.income === 0 &&
                        transactionRatio.expenses === 0
                          ? 0
                          : (transactionRatio.income /
                              (transactionRatio.income +
                                transactionRatio.expenses)) *
                            100
                      }%`,
                    }}
                  />
                </div>
                <div className="mt-1 text-gray-400">{ratioText}</div>
              </div>
            ) : (
              <div className="text-gray-400 text-xs">No data yet.</div>
            )}
          </WidgetCard>
        </div>
        {/* Manage customers card (dashboard right side) */}
<div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 text-xs flex flex-col justify-between">
  <div>
    <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
      Manage customers
    </div>
    <p className="mt-1 text-[11px] text-slate-500">
      Open the full customer directory, update profiles,
      review accounts and loans.
    </p>
  </div>
  <button
    onClick={() => navigate("/admin/customers")}
    className="mt-3 inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] hover:bg-blue-700"
  >
    Go to customers →
  </button>
</div>

      </div>
    </div>
  );
}

// Wrap in your existing AdminLayout (sidebar, topbar)
export default function AdminDashboardPage() {
  return (
    <AdminLayout>
      <DashboardContent />
    </AdminLayout>
  );
}
