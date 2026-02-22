// src/pages/AdminTransactionsPage.jsx
import React, { useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import { useAdminStore } from "../store/adminStore";

const Amount = ({ value }) => {
  const num = Number(value || 0);
  const positive = num >= 0;
  return (
    <span
      className={
        positive
          ? "text-emerald-600 font-semibold"
          : "text-red-500 font-semibold"
      }
    >
      {positive ? "+" : "-"}${Math.abs(num).toFixed(2)}
    </span>
  );
};

export default function AdminTransactionsPage() {
  const {
    dashboardStats,
    fetchDashboardStats,
    loadingStats,
    error,
    resetAdminError,
  } = useAdminStore();

  useEffect(() => {
    resetAdminError();
    fetchDashboardStats();
  }, [fetchDashboardStats, resetAdminError]);

  const summary = dashboardStats?.summary || {};
  const recentTransactions = dashboardStats?.recentTransactions || [];

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Transactions
            </h1>
            <p className="text-xs text-gray-500">
              Read-only overview of the latest platform transactions.
            </p>
          </div>

          {loadingStats && (
            <div className="text-xs text-gray-500">
              Loading transaction stats…
            </div>
          )}
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-4 py-3">
            <div className="text-[11px] uppercase text-gray-500">
              Transactions today
            </div>
            <div className="mt-1 text-lg font-semibold text-gray-900">
              {Number(summary.todayTransactionsCount || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-4 py-3">
            <div className="text-[11px] uppercase text-gray-500">
              Volume today
            </div>
            <div className="mt-1 text-lg font-semibold text-gray-900">
              ${Number(summary.todayVolumeUSD || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-4 py-3">
            <div className="text-[11px] uppercase text-gray-500">
              Total accounts
            </div>
            <div className="mt-1 text-lg font-semibold text-gray-900">
              {Number(summary.totalAccounts || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-4 py-3">
            <div className="text-[11px] uppercase text-gray-500">
              Total balance
            </div>
            <div className="mt-1 text-lg font-semibold text-gray-900">
              ${Number(summary.totalBalanceUSD || 0).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Transactions table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-100 flex justify-between text-[11px] text-gray-500">
            <span>Recent transactions</span>
            <span>{recentTransactions.length} rows</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">When</th>
                  <th className="px-4 py-2 text-left font-medium">Customer</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Description
                  </th>
                  <th className="px-4 py-2 text-left font-medium">From acc</th>
                  <th className="px-4 py-2 text-left font-medium">To acc</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {!loadingStats && recentTransactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-gray-400"
                    >
                      No transactions found.
                    </td>
                  </tr>
                )}

                {recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-t border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-4 py-2 text-gray-500">
                      {tx.date ? new Date(tx.date).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-800">
                      {tx.customerName || "Customer"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {tx.description || "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {tx.fromAccountNumber || "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {tx.toAccountNumber || "—"}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Amount value={tx.amount} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
