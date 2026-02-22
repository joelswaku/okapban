// src/pages/AdminStaffPage.jsx
import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { useAdminStore } from "../store/adminStore";

export default function AdminStaffPage() {
  const {
    users,
    usersTotal,
    userQuery,
    fetchUsers,
    loadingUsers,
    toggleUserActive,
    setUserQuery,
    error,
  } = useAdminStore();

  const [search, setSearch] = useState(userQuery.search || "");

  useEffect(() => {
    // load first page
    fetchUsers({ limit: 50 });
  }, [fetchUsers]);

  const handleApplyFilters = () => {
    setUserQuery({ search, page: 1 });
    fetchUsers({ search, page: 1, limit: 50, role: userQuery.role });
  };

  const handleRoleFilter = (role) => {
    setUserQuery({ role, page: 1 });
    fetchUsers({ role, page: 1, limit: 50, search });
  };

  const roles = ["all", "admin", "manager", "teller", "support"];

  return (
    <AdminLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Staff directory
            </h1>
            <p className="text-xs text-gray-500">
              Total staff:{" "}
              <span className="font-medium">{usersTotal}</span>
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search by email or role"
              className="border border-gray-300 rounded-lg px-3 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApplyFilters();
              }}
            />
            <button
              onClick={handleApplyFilters}
              className="text-xs px-3 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Search
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {roles.map((r) => (
            <button
              key={r}
              onClick={() => handleRoleFilter(r)}
              className={`px-3 py-1 rounded-full border ${
                userQuery.role === r
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {r === "all" ? "All" : r}
            </button>
          ))}
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-100 flex justify-between text-[11px] text-gray-500">
            <span>Staff</span>
            <span>{loadingUsers ? "Loading…" : `${users.length} rows`}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Email</th>
                  <th className="px-4 py-2 text-left font-medium">Role</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Created at
                  </th>
                  <th className="px-4 py-2 text-left font-medium">
                    Last login
                  </th>
                  <th className="px-4 py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && !loadingUsers && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-gray-400"
                    >
                      No staff found.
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
                      {u.employeeRole || u.role}
                    </td>
                    <td className="px-4 py-2 text-gray-400">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-400">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() =>
                          toggleUserActive(u.id, u.isActive ?? true)
                        }
                        className={`px-2 py-0.5 rounded-full text-[10px] ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </button>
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
