// src/pages/AdminStaffPage.jsx
import React, { useEffect, useState, useMemo } from "react";
import AdminLayout from "../components/AdminLayout";
import { useAdminStore } from "../store/adminStore";

const ROLES = [
  { value: "all", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "teller", label: "Teller" },
  { value: "support", label: "Support" },
  { value: "customer", label: "Customer" },
];

export default function AdminStaffPage() {
  const {
    users,
    usersTotal,
    userQuery,
    fetchUsers,
    toggleUserActive,
    setUserQuery,
    loadingUsers,
    error,
    resetAdminError,
  } = useAdminStore();

  const [search, setSearch] = useState(userQuery.search || "");
  const [roleFilter, setRoleFilter] = useState(userQuery.role || "all");

  // initial load
  useEffect(() => {
    resetAdminError();
    fetchUsers({ page: 1 });
  }, [fetchUsers, resetAdminError]);

  const totalPages = useMemo(() => {
    if (!usersTotal || !userQuery.limit) return 1;
    return Math.max(1, Math.ceil(usersTotal / userQuery.limit));
  }, [usersTotal, userQuery.limit]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers({ page: 1, search, role: roleFilter });
  };

  const handleRoleChange = (value) => {
    setRoleFilter(value);
    // reset to page 1 when role changes
    fetchUsers({ page: 1, search, role: value });
  };

  const handlePageChange = (direction) => {
    const newPage =
      direction === "next" ? userQuery.page + 1 : userQuery.page - 1;
    if (newPage < 1 || newPage > totalPages) return;
    setUserQuery({ page: newPage });
    fetchUsers({ page: newPage, search, role: roleFilter });
  };

  const currentRangeText = useMemo(() => {
    if (!usersTotal) return "0 of 0";
    const start = (userQuery.page - 1) * userQuery.limit + 1;
    const end = Math.min(usersTotal, userQuery.page * userQuery.limit);
    return `${start}–${end} of ${usersTotal}`;
  }, [usersTotal, userQuery.page, userQuery.limit]);

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Staff</h1>
            <p className="text-xs text-gray-500">
              Manage staff roles and access for the Okapi back-office.
            </p>
          </div>

          {loadingUsers && (
            <div className="text-xs text-gray-500">Loading staff list…</div>
          )}
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Filters */}
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white rounded-2xl shadow-sm border border-gray-200 px-4 py-3 flex flex-col md:flex-row gap-3 md:items-center md:justify-between"
        >
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              placeholder="Search by email or name…"
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="submit"
              className="px-3 py-2 text-xs rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Search
            </button>
          </div>

          <div className="flex gap-2 items-center">
            <select
              className="border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white"
              value={roleFilter}
              onChange={(e) => handleRoleChange(e.target.value)}
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            <div className="text-[11px] text-gray-400 whitespace-nowrap">
              {currentRangeText}
            </div>
          </div>
        </form>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-100 flex justify-between text-[11px] text-gray-500">
            <span>Staff accounts</span>
            <span>{users.length} rows on this page</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Email</th>
                  <th className="px-4 py-2 text-left font-medium">Role</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Employee role
                  </th>
                  <th className="px-4 py-2 text-left font-medium">Created</th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {!loadingUsers && users.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-gray-400"
                    >
                      No staff accounts found.
                    </td>
                  </tr>
                )}

                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="border-t border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-4 py-2 text-gray-800">{u.email}</td>
                    <td className="px-4 py-2 text-gray-500">
                      {u.role || "customer"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {u.employeeRole || "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() =>
                          toggleUserActive(u.id, !!u.isActive)
                        }
                        className="inline-flex items-center px-3 py-1 rounded-xl text-[11px] border border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      >
                        {u.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
            <div>{currentRangeText}</div>
            <div className="flex gap-2">
              <button
                disabled={userQuery.page <= 1}
                onClick={() => handlePageChange("prev")}
                className={`px-3 py-1 rounded-xl border text-xs ${
                  userQuery.page <= 1
                    ? "border-gray-200 text-gray-300 cursor-not-allowed"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                Previous
              </button>
              <button
                disabled={userQuery.page >= totalPages}
                onClick={() => handlePageChange("next")}
                className={`px-3 py-1 rounded-xl border text-xs ${
                  userQuery.page >= totalPages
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
