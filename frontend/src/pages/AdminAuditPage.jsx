// src/pages/AdminAuditPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import AdminLayout from "../components/AdminLayout";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";

/**
 * Filters we show in the UI
 */
const defaultFilters = {
  targetCustomerId: "",
  actorUserId: "",
  actionType: "",
  tableName: "",
  dateFrom: "",
  dateTo: "",
  sort: "desc",
};

export default function AdminAuditPage() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);        // UI form
  const [appliedFilters, setAppliedFilters] = useState(defaultFilters); // actually used for requests
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50); // will be updated from backend meta if present
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Fetch logs from backend
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/admin/audit/logs", {
        params: {
          page,
          limit,
          targetCustomerId: appliedFilters.targetCustomerId || undefined,
          actorUserId: appliedFilters.actorUserId || undefined,
          actionType: appliedFilters.actionType || undefined,
          tableName: appliedFilters.tableName || undefined,
          dateFrom: appliedFilters.dateFrom || undefined,
          dateTo: appliedFilters.dateTo || undefined,
          sort: appliedFilters.sort || "desc",
        },
      });

      const payload = res.data || {};

      // Support both:
      // { data, total, page, limit/pageSize }  OR  simple [rows]
      const rows = Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload)
        ? payload
        : [];

      setLogs(rows);
      setTotal(typeof payload.total === "number" ? payload.total : rows.length);

      if (payload.page) setPage(payload.page);
      if (payload.limit) setLimit(payload.limit);
      if (payload.pageSize) setLimit(payload.pageSize);
    } catch (err) {
      console.error("fetchLogs error:", err);
      toast.error(
        err.response?.data?.message || "Failed to load audit logs"
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, appliedFilters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  /* ------------------ FILTERS ------------------ */

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = () => {
    setAppliedFilters(filters);
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setPage(1);
  };

  /* ------------------ EXPORT PDF ------------------ */

  const handleExportPdf = async () => {
    try {
      setExporting(true);

      const res = await axios.get("/admin/audit/logs/export-pdf", {
        params: {
          targetCustomerId: appliedFilters.targetCustomerId || undefined,
          actorUserId: appliedFilters.actorUserId || undefined,
          actionType: appliedFilters.actionType || undefined,
          tableName: appliedFilters.tableName || undefined,
          dateFrom: appliedFilters.dateFrom || undefined,
          dateTo: appliedFilters.dateTo || undefined,
          sort: appliedFilters.sort || "desc",
        },
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `okapi-audit-logs-${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Audit logs exported as PDF");
    } catch (err) {
      console.error("export PDF error:", err);
      toast.error(
        err.response?.data?.message || "Failed to export audit logs PDF"
      );
    } finally {
      setExporting(false);
    }
  };

  /* ------------------ PAGINATION ------------------ */

  const handlePageChange = (direction) => {
    const next = page + direction;
    if (next < 1 || next > totalPages) return;
    setPage(next);
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Audit logs
            </h1>
            <p className="text-xs text-slate-500">
              Full history of staff actions (accounts, KYC, loans, transfers…).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearFilters}
              className="px-3 py-1.5 text-[11px] rounded-lg border border-slate-300 text-slate-600"
            >
              Clear filters
            </button>
            <button
              onClick={handleApplyFilters}
              className="px-3 py-1.5 text-[11px] rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50"
            >
              Apply filters
            </button>
            <button
              onClick={handleExportPdf}
              disabled={exporting || loading}
              className="px-3 py-1.5 text-[11px] rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {exporting ? "Exporting…" : "Export PDF"}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 text-[11px]">
            <FilterInput
              label="Target customer ID"
              name="targetCustomerId"
              value={filters.targetCustomerId}
              onChange={handleFilterChange}
              placeholder="e.g. 120"
            />
            <FilterInput
              label="Actor user ID"
              name="actorUserId"
              value={filters.actorUserId}
              onChange={handleFilterChange}
              placeholder="staff user id"
            />
            <FilterInput
              label="Table name"
              name="tableName"
              value={filters.tableName}
              onChange={handleFilterChange}
              placeholder="Customers / Accounts / IdentityDocuments…"
            />
            <FilterInput
              label="Action type"
              name="actionType"
              value={filters.actionType}
              onChange={handleFilterChange}
              placeholder="create / update / kyc_verified…"
            />

            <FilterInput
              label="From date"
              name="dateFrom"
              type="date"
              value={filters.dateFrom}
              onChange={handleFilterChange}
            />
            <FilterInput
              label="To date"
              name="dateTo"
              type="date"
              value={filters.dateTo}
              onChange={handleFilterChange}
            />

            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">
                Sort
              </label>
              <select
                name="sort"
                value={filters.sort}
                onChange={handleFilterChange}
                className="w-full border rounded-lg px-2 py-1.5 text-[11px]"
              >
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </div>
          </div>
        </div>

        {/* Logs table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-100 flex justify-between text-[11px] text-slate-500">
            <span>Audit entries</span>
            <span>
              {total} total • page {page} / {totalPages}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Time</th>
                  <th className="px-4 py-2 text-left font-medium">Actor</th>
                  <th className="px-4 py-2 text-left font-medium">Action</th>
                  <th className="px-4 py-2 text-left font-medium">Table</th>
                  <th className="px-4 py-2 text-left font-medium">Record</th>
                  <th className="px-4 py-2 text-left font-medium">Details</th>
                  <th className="px-4 py-2 text-left font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
  {logs.map((log) => {
    const actorLabel = log.userEmail
      ? `${log.userEmail} (ID: ${log.userId || "-"})`
      : log.userId
      ? `User #${log.userId}`
      : "System";

    return (
      <tr key={log.id} className="border-t border-slate-100 hover:bg-slate-50">
        <td className="px-3 py-2 text-xs text-slate-500">
          {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}
        </td>
        <td className="px-3 py-2 text-xs text-slate-700">
          {actorLabel}
        </td>
        <td className="px-3 py-2 text-xs text-slate-700">
          {log.actionType}
        </td>
        <td className="px-3 py-2 text-xs text-slate-500">
          {log.tableName}
        </td>
        <td className="px-3 py-2 text-xs text-slate-500">
          {log.recordId ?? "—"}
        </td>
        <td className="px-3 py-2 text-[11px] text-slate-500 max-w-xs truncate">
          {log.newValue
            ? JSON.stringify(log.newValue).slice(0, 80) +
              (JSON.stringify(log.newValue).length > 80 ? "…" : "")
            : ""}
        </td>
      </tr>
    );
  })}
</tbody>

            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <div>{loading ? "Loading audit logs…" : ""}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(-1)}
                disabled={page === 1 || loading}
                className="px-2 py-1 border rounded-lg disabled:opacity-40"
              >
                Prev
              </button>
              <button
                onClick={() => handlePageChange(1)}
                disabled={page === totalPages || loading}
                className="px-2 py-1 border rounded-lg disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

function FilterInput({ label, ...props }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-500 mb-0.5">
        {label}
      </label>
      <input
        {...props}
        className="w-full border rounded-lg px-2 py-1.5 text-[11px]"
      />
    </div>
  );
}
