// src/pages/AdminSecurityPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { useAdminStore } from "../store/adminStore";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function AdminSecurityPage() {
  const {
    loginEvents,
    eventsTotal,
    eventsQuery,
    fetchLoginEvents,
    setEventsQuery,
    loadingEvents,
    error,
    resetAdminError,
  } = useAdminStore();

  const { user } = useBankAuthStore();
  const isSuperAdmin = user?.role === "superadmin";
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState("all"); // "all" | "suspicious"

  useEffect(() => {
    resetAdminError();
    fetchLoginEvents({ page: 1 });
  }, [fetchLoginEvents, resetAdminError]);

  const totalPages = useMemo(() => {
    if (!eventsTotal || !eventsQuery.limit) return 1;
    return Math.max(1, Math.ceil(eventsTotal / eventsQuery.limit));
  }, [eventsTotal, eventsQuery.limit]);

  const currentRangeText = useMemo(() => {
    if (!eventsTotal) return "0 of 0";
    const start = (eventsQuery.page - 1) * eventsQuery.limit + 1;
    const end = Math.min(eventsTotal, eventsQuery.page * eventsQuery.limit);
    return `${start}–${end} of ${eventsTotal}`;
  }, [eventsTotal, eventsQuery.page, eventsQuery.limit]);

  const handlePageChange = (direction) => {
    const newPage =
      direction === "next" ? eventsQuery.page + 1 : eventsQuery.page - 1;
    if (newPage < 1 || newPage > totalPages) return;
    setEventsQuery({ page: newPage });
    fetchLoginEvents({ page: newPage });
  };

  // ---- Derived stats (only from currently loaded page) ----
  const failedEvents = useMemo(
    () => loginEvents.filter((e) => !e.isSuccessful),
    [loginEvents]
  );

  const suspiciousEvents = useMemo(
    () =>
      loginEvents.filter(
        (e) => !e.isSuccessful || (e.suspiciousReason && e.suspiciousReason !== "")
      ),
    [loginEvents]
  );

  const filteredEvents = useMemo(() => {
    if (viewMode === "all") return loginEvents;
    return suspiciousEvents;
  }, [viewMode, loginEvents, suspiciousEvents]);

  const getSuspiciousBadge = (e) => {
    if (!e.suspiciousReason && e.isSuccessful) return null;

    if (
      e.suspiciousReason === "account_locked" ||
      e.suspiciousReason === "account_locked_attempt"
    ) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
          Account locked
        </span>
      );
    }

    if (!e.isSuccessful && e.suspiciousReason === "bad_password") {
      return (
        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
          Wrong password
        </span>
      );
    }

    if (!e.isSuccessful && !e.suspiciousReason) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-100">
          Failed login
        </span>
      );
    }

    if (e.suspiciousReason) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-700 border border-sky-200">
          {e.suspiciousReason}
        </span>
      );
    }

    return null;
  };

  const handleViewAudit = (userId) => {
    if (!userId) return;
    navigate(`/admin/audit?userId=${userId}`);
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header + filters */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Security Activity
            </h1>
            <p className="text-xs text-gray-500">
              Login attempts and suspicious activity for staff.
              {isSuperAdmin && (
                <> Full audit trail is available on the Audit page.</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View toggle: all vs suspicious */}
            <div className="inline-flex rounded-full border border-gray-200 bg-white p-1 text-[11px]">
              <button
                onClick={() => setViewMode("all")}
                className={`px-3 py-1 rounded-full ${
                  viewMode === "all"
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                All events
              </button>
              <button
                onClick={() => setViewMode("suspicious")}
                className={`px-3 py-1 rounded-full ${
                  viewMode === "suspicious"
                    ? "bg-red-600 text-white"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                Suspicious only
              </button>
            </div>

            {loadingEvents && (
              <div className="text-xs text-gray-500">Loading events…</div>
            )}
          </div>
        </div>

        {/* Small summary chips (current page only) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
          <div className="bg-white border border-gray-200 rounded-2xl px-3 py-2 flex flex-col gap-1">
            <span className="text-gray-500">Events on this page</span>
            <span className="text-lg font-semibold text-gray-900">
              {loginEvents.length}
            </span>
          </div>
          <div className="bg-white border border-amber-200 rounded-2xl px-3 py-2 flex flex-col gap-1">
            <span className="text-amber-700">Failed logins</span>
            <span className="text-lg font-semibold text-amber-800">
              {failedEvents.length}
            </span>
          </div>
          <div className="bg-white border border-red-200 rounded-2xl px-3 py-2 flex flex-col gap-1">
            <span className="text-red-700">Suspicious activity</span>
            <span className="text-lg font-semibold text-red-800">
              {suspiciousEvents.length}
            </span>
          </div>
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-100 flex justify-between text-[11px] text-gray-500">
            <span>
              {viewMode === "all" ? "Login events" : "Suspicious login events"}
            </span>
            <span>{currentRangeText}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">When</th>
                  <th className="px-4 py-2 text-left font-medium">User</th>
                  <th className="px-4 py-2 text-left font-medium">IP</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Device / Agent
                  </th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Suspicious
                  </th>
                  {isSuperAdmin && (
                    <th className="px-4 py-2 text-left font-medium">
                      Audit trail
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {!loadingEvents && filteredEvents.length === 0 && (
                  <tr>
                    <td
                      colSpan={isSuperAdmin ? 7 : 6}
                      className="px-4 py-6 text-center text-gray-400"
                    >
                      {viewMode === "all"
                        ? "No login events recorded yet."
                        : "No suspicious login events on this page."}
                    </td>
                  </tr>
                )}

                {filteredEvents.map((e) => {
                  const isSuspicious =
                    !e.isSuccessful ||
                    (e.suspiciousReason && e.suspiciousReason !== "");

                  return (
                    <tr
                      key={e.id}
                      className={`border-t border-gray-100 ${
                        isSuspicious
                          ? "bg-red-50/40 hover:bg-red-50"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="px-4 py-2 text-gray-500">
                        {e.createdAt
                          ? new Date(e.createdAt).toLocaleString()
                          : "—"}
                      </td>
                      <td className="px-4 py-2 text-gray-800">
                        {e.userEmail || (e.userId ? `User #${e.userId}` : "—")}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {e.ipAddress || "—"}
                      </td>
                      <td className="px-4 py-2 text-gray-500 max-w-xs truncate">
                        {e.userAgent || "—"}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            e.isSuccessful
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          {e.isSuccessful ? "Success" : "Failed"}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-500 flex items-center gap-1">
                        {getSuspiciousBadge(e)}
                      </td>

                      {isSuperAdmin && (
                        <td className="px-4 py-2">
                          {e.userId ? (
                            <button
                              onClick={() => handleViewAudit(e.userId)}
                              className="inline-flex px-2.5 py-1 rounded-full border border-slate-200 text-[10px] text-slate-700 hover:bg-slate-50"
                            >
                              View audit
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              —
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
            <div>{currentRangeText}</div>
            <div className="flex gap-2">
              <button
                disabled={eventsQuery.page <= 1}
                onClick={() => handlePageChange("prev")}
                className={`px-3 py-1 rounded-xl border text-xs ${
                  eventsQuery.page <= 1
                    ? "border-gray-200 text-gray-300 cursor-not-allowed"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                Previous
              </button>
              <button
                disabled={eventsQuery.page >= totalPages}
                onClick={() => handlePageChange("next")}
                className={`px-3 py-1 rounded-xl border text-xs ${
                  eventsQuery.page >= totalPages
                    ? "border-gray-200 text-gray-300 cursor-not-allowed"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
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
