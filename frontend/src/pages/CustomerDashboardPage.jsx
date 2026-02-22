

// src/pages/CustomerDashboardPage.jsx
import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";
import { useCustomerSecurityStore } from "../store/customerSecurityStore";
import { ArrowUpRight, CreditCard, ShieldCheck } from "lucide-react";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function CustomerDashboardPage() {
  const { customer, user } = useBankAuthStore();
  const { events, fetchLoginEvents } = useCustomerSecurityStore();

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingTx, setLoadingTx] = useState(true);

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        setLoadingAccounts(true);
        // ✅ matches server.js: app.use("/api/customer", customerAccountRoutes);
        const res = await axios.get("/customer/accounts");
        setAccounts(res.data?.accounts || res.data || []);
      } catch (err) {
        console.error("Dashboard accounts error:", err);
        setAccounts([]);
      } finally {
        setLoadingAccounts(false);
      }
    };

    const loadTx = async () => {
      try {
        setLoadingTx(true);
        // ✅ matches server.js: app.use("/api/customer", customerTransferRoutes);
        const res = await axios.get("/customer/transfers", {
          params: { limit: 5 },
        });

        // support different response shapes (transfers / transactions / data)
        const list =
          res.data?.transfers ||
          res.data?.transactions ||
          res.data?.data ||
          res.data ||
          [];

        setTransactions(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error("Dashboard tx error:", err);
        setTransactions([]);
      } finally {
        setLoadingTx(false);
      }
    };

    loadAccounts();
    loadTx();

    // ✅ this will hit /api/customer/security/login-events after we fix the store
    fetchLoginEvents({ page: 1, limit: 1 });
  }, [fetchLoginEvents]);

  const primaryAccount = accounts[0];
  const lastEvent = events[0];
  const lastDeviceLabel = lastEvent
    ? `${lastEvent.ipAddress || "Unknown IP"} • ${
        lastEvent.userAgent?.slice(0, 32) || "Device"
      }`
    : "No recent activity";

  return (
    <CustomerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-400">
              Hi, {customer?.firstName || user?.email || "there"} 👋
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-50">
              Your Okapi overview
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              See balances, latest activity and quick actions.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-[11px] border border-slate-700 text-slate-200">
            <ShieldCheck size={14} className="text-emerald-300" />
            <span className="text-slate-400">Last device:</span>
            <span className="font-medium">{lastDeviceLabel}</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-5">
          {/* LEFT COLUMN */}
          <div className="space-y-4">
            {/* Balance card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 text-slate-950 p-5 sm:p-6">
              <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-emerald-400/30 blur-3xl" />
              <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-emerald-100/80">
                    {primaryAccount?.currency || "USD"} • MAIN BALANCE
                  </p>
                  <div className="mt-2 text-3xl font-semibold">
                    {loadingAccounts
                      ? "•••••"
                      : `${primaryAccount?.currentBalance?.toLocaleString?.() ??
                          primaryAccount?.currentBalance ??
                          "0.00"} ${
                          primaryAccount?.currency || "USD"
                        }`}
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-100/90">
                    Account {primaryAccount?.accountNumber || "—"}
                  </p>
                </div>

                <button className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-slate-950/80 text-emerald-100 hover:bg-slate-950 text-[11px]">
                  <ArrowUpRight size={14} />
                  New transfer
                </button>
              </div>
            </div>

            {/* Recent transactions */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  Recent activity
                </h2>
              </div>

              {loadingTx ? (
                <div className="text-xs text-slate-400">Loading…</div>
              ) : transactions.length === 0 ? (
                <div className="text-xs text-slate-500">
                  No transactions yet.
                </div>
              ) : (
                <ul className="space-y-2 text-xs">
                  {transactions.map((tx) => (
                    <li
                      key={tx.id || tx.transactionId}
                      className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
                    >
                      <div>
                        <div className="font-medium text-slate-100">
                          {tx.description || tx.reference || "Transaction"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {tx.createdAt || tx.date
                            ? new Date(
                                tx.createdAt || tx.date
                              ).toLocaleString()
                            : "—"}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`font-semibold ${
                            tx.transactionType === "credit" ||
                            tx.type === "credit"
                              ? "text-emerald-300"
                              : "text-rose-300"
                          }`}
                        >
                          {tx.transactionType === "credit" ||
                          tx.type === "credit"
                            ? "+"
                            : "-"}
                          {tx.amount?.toLocaleString?.() ??
                            tx.amount ??
                            0}{" "}
                          {tx.currency || primaryAccount?.currency || "USD"}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Accounts summary
              </h2>
              {accounts.length === 0 ? (
                <div className="text-xs text-slate-500">
                  No accounts yet. When your Okapi account is fully opened, it
                  will appear here.
                </div>
              ) : (
                accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between text-xs bg-slate-950 rounded-xl px-3 py-2 mt-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-7 w-7 rounded-xl bg-slate-900 flex items-center justify-center">
                        <CreditCard size={14} className="text-emerald-300" />
                      </span>
                      <div>
                        <div className="font-medium text-slate-100">
                          {acc.accountType} • {acc.currency}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {acc.accountNumber}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-slate-100">
                        {acc.currentBalance?.toLocaleString?.() ??
                          acc.currentBalance ??
                          0}{" "}
                        {acc.currency}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {acc.accountStatus}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
