// src/pages/SuperAdminToolsPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import AdminLayout from "../components/AdminLayout";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";

export default function SuperAdminToolsPage() {
  const [deleteCustomerId, setDeleteCustomerId] = useState("");

  const [searchEmail, setSearchEmail] = useState("");
  const [staffUser, setStaffUser] = useState(null);

  const [loadingUser, setLoadingUser] = useState(false);
  const [saving, setSaving] = useState(false);

  const [staffList, setStaffList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const [lockMinutes, setLockMinutes] = useState("15");

  // ✅ helper: load staff list
  const loadStaffList = useCallback(async () => {
    try {
      setLoadingList(true);
      const res = await axios.get("/admin/super/users");
      setStaffList(res.data?.data || []);
    } catch (err) {
      console.error("loadStaffList error:", err);
      toast.error(err.response?.data?.message || "Failed to load staff list");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadStaffList();
  }, [loadStaffList]);

  // ✅ Load a single staff user by email
  const handleLoadStaff = async () => {
    const q = searchEmail.trim();
    if (!q) return toast.error("Enter an email to search");

    try {
      setLoadingUser(true);
      const res = await axios.get("/admin/users", {
        params: { search: q, limit: 1 },
      });

      const user = res.data?.data?.[0];
      if (!user) {
        setStaffUser(null);
        return toast.error("No user found for that email");
      }

      setStaffUser(user);
      toast.success("User loaded");
    } catch (err) {
      console.error("Load staff error:", err);
      toast.error(err.response?.data?.message || "Failed to load user");
    } finally {
      setLoadingUser(false);
    }
  };

  // ✅ Delete customer deep
  const handleDeleteCustomer = async () => {
    const id = Number(deleteCustomerId);
    if (!id) return toast.error("Enter a valid numeric customer ID");

    if (!window.confirm(`Really delete customer #${id}? This is irreversible.`)) {
      return;
    }

    try {
      setSaving(true);
      await axios.delete(`/admin/customers/${id}`);
      toast.success(`Customer #${id} deleted`);
      setDeleteCustomerId("");
    } catch (err) {
      console.error("Delete customer error:", err);
      toast.error(err.response?.data?.message || "Failed to delete customer");
    } finally {
      setSaving(false);
    }
  };

  // ✅ Block / Unblock
  const handleBlockUnblock = async (block) => {
    if (!staffUser) return;

    const endpoint = block ? "block" : "unblock";

    try {
      setSaving(true);

      const body =
        block && lockMinutes
          ? {
              reason: "Manually blocked by super admin",
              lockMinutes: lockMinutes === "permanent" ? 0 : Number(lockMinutes),
            }
          : {};

      const res = await axios.post(`/admin/users/${staffUser.id}/${endpoint}`, body);

      const updated = res.data?.user || res.data?.data?.user;
      if (!updated) throw new Error("No user returned from API");

      toast.success(block ? "User blocked" : "User unblocked");
      setStaffUser((prev) => ({ ...prev, ...updated }));

      // refresh list so table always matches DB
      await loadStaffList();
    } catch (err) {
      console.error("Block/unblock error:", err);
      toast.error(err.response?.data?.message || err.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  // ✅ Promote / set employee_role (teller/manager/support/admin/superadmin)
  const handlePromote = async (employeeRole) => {
    if (!staffUser) return;

    try {
      setSaving(true);

      const res = await axios.patch(`/admin/users/${staffUser.id}/role`, {
        employeeRole,
      });

      const updated = res.data?.user || res.data?.data?.user;
      if (!updated) throw new Error("No user returned from API");

      toast.success("User updated");
      setStaffUser((prev) => ({ ...prev, ...updated }));

      await loadStaffList();
    } catch (err) {
      console.error("Promote error:", err);
      toast.error(err.response?.data?.message || err.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  // ✅ Revoke staff access (make customer)
  const handleDemoteToCustomer = async (userOverride) => {
    const target = userOverride || staffUser;
    if (!target) return;

    if (!window.confirm(`Remove staff role from ${target.email} and make them customer?`)) {
      return;
    }

    try {
      setSaving(true);

      const res = await axios.patch(`/admin/users/${target.id}/role`, {
        role: "customer",
        employeeRole: null,
      });

      const updated = res.data?.user || res.data?.data?.user;
      if (!updated) throw new Error("No user returned from API");

      toast.success("Staff access revoked");

      // clear editor if it's the same user
      setStaffUser((prev) => (prev?.id === target.id ? updated : prev));

      await loadStaffList();
    } catch (err) {
      console.error("Demote error:", err);
      toast.error(err.response?.data?.message || err.message || "Failed to revoke");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-slate-900">Super admin tools</h1>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            God mode
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Deep customer deletion, block/unblock users, promote/demote staff, and manage privileged accounts.
        </p>

        {/* TOP GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* DELETE CUSTOMER */}
          <section className="bg-white rounded-2xl border border-rose-200 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-rose-700 mb-2">
              Danger zone – Delete customer
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Deep delete a customer and all related data. This action is irreversible and is logged.
            </p>

            <div className="space-y-3 text-xs">
              <label className="block text-[11px] text-slate-600">Customer ID</label>
              <input
                type="number"
                className="w-full border rounded-lg px-2 py-1.5 text-xs"
                value={deleteCustomerId}
                onChange={(e) => setDeleteCustomerId(e.target.value)}
                placeholder="e.g. 81"
              />

              <button
                onClick={handleDeleteCustomer}
                disabled={saving}
                className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? "Processing…" : "Delete customer"}
              </button>
            </div>
          </section>

          {/* STAFF MANAGEMENT */}
          <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-emerald-700 mb-2">
              Staff management
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Load a user by email, set employee role, block/unblock, or revoke staff access.
            </p>

            {/* Search */}
            <div className="flex gap-2 mb-3">
              <input
                type="email"
                className="flex-1 border rounded-lg px-2 py-1.5 text-xs"
                placeholder="staff email…"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
              />
              <button
                onClick={handleLoadStaff}
                disabled={loadingUser}
                className="px-3 py-1.5 rounded-lg text-xs bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loadingUser ? "Loading…" : "Load"}
              </button>
            </div>

            {!staffUser && !loadingUser && (
              <p className="text-[11px] text-slate-400">No user loaded yet.</p>
            )}

            {staffUser && (
              <div className="mt-3 border rounded-xl p-3 text-xs space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-800">{staffUser.email}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {staffUser.role || "—"}
                  </span>
                </div>

                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>
                    Employee role:{" "}
                    <span className="font-semibold">
                      {staffUser.employeeRole || "—"}
                    </span>
                  </span>
                  <span>
                    Status:{" "}
                    <span className="font-semibold">
                      {staffUser.isActive ? "Active" : "Blocked"}
                    </span>
                  </span>
                </div>

                {staffUser.lockedUntil && (
                  <div className="text-[11px] text-slate-500">
                    Locked until:{" "}
                    <span className="font-mono">
                      {new Date(staffUser.lockedUntil).toLocaleString()}
                    </span>
                  </div>
                )}

                {/* Lock duration */}
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] text-slate-500">Lock duration:</span>
                  <select
                    className="border rounded-lg px-2 py-1 text-[11px]"
                    value={lockMinutes}
                    onChange={(e) => setLockMinutes(e.target.value)}
                  >
                    <option value="5">5 minutes</option>
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="permanent">Permanent</option>
                  </select>
                </div>

                {/* Actions */}
                <div className="mt-3 flex flex-wrap gap-2 items-center">
                  {staffUser.isActive ? (
                    <button
                      onClick={() => handleBlockUnblock(true)}
                      disabled={saving}
                      className="px-3 py-1 rounded-lg text-xs bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      Block
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBlockUnblock(false)}
                      disabled={saving}
                      className="px-3 py-1 rounded-lg text-xs bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Unblock
                    </button>
                  )}

                  <button
                    onClick={() => handlePromote("teller")}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Teller
                  </button>
                  <button
                    onClick={() => handlePromote("manager")}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Manager
                  </button>
                  <button
                    onClick={() => handlePromote("support")}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Support
                  </button>

                  <button
                    onClick={() => handlePromote("admin")}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-emerald-300 text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    Admin
                  </button>

                  <button
                    onClick={() => handlePromote("superadmin")}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-amber-400 text-amber-700 hover:bg-amber-50 disabled:opacity-60"
                  >
                    Superadmin
                  </button>

                  <button
                    onClick={() => handleDemoteToCustomer()}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg text-xs border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* ALL STAFF LIST */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                All staff & super admins
              </h2>
              <p className="text-xs text-slate-500">
                Users with role != customer OR employee_role not null.
              </p>
            </div>

            <button
              onClick={loadStaffList}
              disabled={loadingList}
              className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingList ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          {loadingList ? (
            <p className="text-[11px] text-slate-400">Loading staff list…</p>
          ) : staffList.length === 0 ? (
            <p className="text-[11px] text-slate-400">No privileged users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-[11px] text-left">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="px-2 py-1">Email</th>
                    <th className="px-2 py-1">Role</th>
                    <th className="px-2 py-1">Employee role</th>
                    <th className="px-2 py-1">Status</th>
                    <th className="px-2 py-1">Locked until</th>
                    <th className="px-2 py-1 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((u) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="px-2 py-1">{u.email}</td>
                      <td className="px-2 py-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
                          {u.role || "—"}
                        </span>
                      </td>
                      <td className="px-2 py-1">{u.employeeRole || "—"}</td>
                      <td className="px-2 py-1">
                        {u.isActive ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                            Blocked
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-1">
                        {u.lockedUntil ? new Date(u.lockedUntil).toLocaleString() : "—"}
                      </td>
                      <td className="px-2 py-1 text-right space-x-1">
                        <button
                          onClick={() => {
                            setStaffUser(u);
                            toast("Loaded into editor above", { icon: "👆" });
                          }}
                          className="px-2 py-0.5 rounded-lg border border-slate-300 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDemoteToCustomer(u)}
                          disabled={saving}
                          className="px-2 py-0.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-60"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
























// // src/pages/SuperAdminToolsPage.jsx
// import React, { useState, useEffect } from "react";
// import AdminLayout from "../components/AdminLayout";
// import axios from "../lib/axios";
// import { toast } from "react-hot-toast";

// export default function SuperAdminToolsPage() {
//   const [deleteCustomerId, setDeleteCustomerId] = useState("");
//   const [searchEmail, setSearchEmail] = useState("");
//   const [staffUser, setStaffUser] = useState(null);
//   const [loadingUser, setLoadingUser] = useState(false);
//   const [saving, setSaving] = useState(false);

//   // list of all staff/superadmins
//   const [staffList, setStaffList] = useState([]);
//   const [loadingList, setLoadingList] = useState(false);

//   // how long to lock when blocking
//   const [lockMinutes, setLockMinutes] = useState("15");

//   // Load all privileged users (any role != customer OR employee_role not null)
//   useEffect(() => {
//     const loadStaffList = async () => {
//       try {
//         setLoadingList(true);
//         const res = await axios.get("/admin/super/users");
//         setStaffList(res.data?.data || []);
//       } catch (err) {
//         console.error("loadStaffList error:", err);
//         toast.error(
//           err.response?.data?.message || "Failed to load staff list"
//         );
//       } finally {
//         setLoadingList(false);
//       }
//     };

//     loadStaffList();
//   }, []);

//   // Load a single staff user by email using /admin/users?search=
//   const handleLoadStaff = async () => {
//     if (!searchEmail.trim()) {
//       toast.error("Enter an email to search");
//       return;
//     }
//     try {
//       setLoadingUser(true);
//       const res = await axios.get("/admin/users", {
//         params: { search: searchEmail.trim(), limit: 1 },
//       });
//       const user = res.data?.data?.[0];
//       if (!user) {
//         setStaffUser(null);
//         toast.error("No staff user found for that email");
//         return;
//       }
//       setStaffUser(user);
//     } catch (err) {
//       console.error("Load staff error:", err);
//       toast.error(err.response?.data?.message || "Failed to load staff user");
//     } finally {
//       setLoadingUser(false);
//     }
//   };

//   // DELETE customer deep
//   const handleDeleteCustomer = async () => {
//     const id = Number(deleteCustomerId);
//     if (!id) {
//       toast.error("Enter a valid numeric customer ID");
//       return;
//     }
//     if (!window.confirm(`Really delete customer #${id}? This is irreversible.`)) {
//       return;
//     }
//     try {
//       setSaving(true);
//       // superDeleteCustomer → DELETE /api/admin/customers/:id
//       await axios.delete(`/admin/customers/${id}`);
//       toast.success(`Customer #${id} deleted`);
//       setDeleteCustomerId("");
//     } catch (err) {
//       console.error("Delete customer error:", err);
//       toast.error(err.response?.data?.message || "Failed to delete customer");
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Block / unblock
//   const handleBlockUnblock = async (block) => {
//     if (!staffUser) return;

//     const endpoint = block ? "block" : "unblock";

//     try {
//       setSaving(true);
//       const body =
//         block && lockMinutes
//           ? {
//               reason: "Manually blocked by super admin",
//               lockMinutes: lockMinutes === "permanent" ? 0 : Number(lockMinutes),
//             }
//           : {};

//       const res = await axios.post(
//         `/admin/users/${staffUser.id}/${endpoint}`,
//         body
//       );
//       const updated = res.data.user;
//       toast.success(block ? "User blocked" : "User unblocked");

//       setStaffUser(updated);
//       setStaffList((prev) =>
//         prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u))
//       );
//     } catch (err) {
//       console.error("Block/unblock error:", err);
//       toast.error(err.response?.data?.message || "Failed to update user status");
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Promote / change role (admin / superadmin / etc.)
//   const handlePromote = async (newRole) => {
//     if (!staffUser) return;

//     try {
//       setSaving(true);
//       const res = await axios.patch(`/admin/users/${staffUser.id}/role`, {
//         role: newRole,
//         employeeRole: newRole,
//       });
//       toast.success("User role updated");
//       const updated = res.data.user;
//       setStaffUser(updated);
//       setStaffList((prev) =>
//         prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u))
//       );
//     } catch (err) {
//       console.error("Promote error:", err);
//       toast.error(
//         err.response?.data?.message || "Failed to update user role"
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Revoke staff access → make them a normal customer (role=customer, employeeRole=null)
//   const handleDemoteToCustomer = async (userOverride) => {
//     const target = userOverride || staffUser;
//     if (!target) return;

//     if (
//       !window.confirm(
//         `Remove staff role from ${target.email} and make them a normal customer?`
//       )
//     ) {
//       return;
//     }

//     try {
//       setSaving(true);
//       const res = await axios.patch(`/admin/users/${target.id}/role`, {
//         role: "customer",
//         employeeRole: null,
//       });
//       const updated = res.data.user;
//       toast.success("User demoted to customer");

//       // if it's the one currently loaded, update
//       setStaffUser((prev) => (prev && prev.id === updated.id ? updated : prev));

//       // remove from staff list because they're no longer privileged
//       setStaffList((prev) => prev.filter((u) => u.id !== updated.id));
//     } catch (err) {
//       console.error("Demote error:", err);
//       toast.error(
//         err.response?.data?.message || "Failed to revoke staff access"
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <AdminLayout>
//       <div className="space-y-6">
//         <div className="flex items-center gap-2">
//           <h1 className="text-xl font-semibold text-slate-900">
//             Super admin tools
//           </h1>
//           <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
//             God mode
//           </span>
//         </div>
//         <p className="text-xs text-slate-500">
//           Deep customer deletion, block / unblock users, promote / demote staff,
//           and manage privileged accounts.
//         </p>

//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//           {/* DELETE CUSTOMER */}
//           <section className="bg-white rounded-2xl border border-rose-200 shadow-sm p-4">
//             <h2 className="text-sm font-semibold text-rose-700 mb-2">
//               Danger zone – Delete customer
//             </h2>
//             <p className="text-xs text-slate-500 mb-3">
//               Deep delete a customer and all related data (accounts, loans,
//               transfers, KYC…). This action is irreversible and is logged
//               in the audit trail.
//             </p>

//             <div className="space-y-3 text-xs">
//               <label className="block text-[11px] text-slate-600">
//                 Customer ID
//               </label>
//               <input
//                 type="number"
//                 className="w-full border rounded-lg px-2 py-1.5 text-xs"
//                 value={deleteCustomerId}
//                 onChange={(e) => setDeleteCustomerId(e.target.value)}
//                 placeholder="e.g. 81"
//               />

//               <button
//                 onClick={handleDeleteCustomer}
//                 disabled={saving}
//                 className="mt-2 inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
//               >
//                 {saving ? "Processing…" : "Delete customer"}
//               </button>
//             </div>
//           </section>

//           {/* STAFF MANAGEMENT */}
//           <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4">
//             <h2 className="text-sm font-semibold text-emerald-700 mb-2">
//               Staff management
//             </h2>
//             <p className="text-xs text-slate-500 mb-3">
//               Find a staff user by email, block or unblock their account,
//               promote them, or revoke staff access completely.
//             </p>

//             {/* Search bar */}
//             <div className="flex gap-2 mb-3">
//               <input
//                 type="email"
//                 className="flex-1 border rounded-lg px-2 py-1.5 text-xs"
//                 placeholder="staff email…"
//                 value={searchEmail}
//                 onChange={(e) => setSearchEmail(e.target.value)}
//               />
//               <button
//                 onClick={handleLoadStaff}
//                 disabled={loadingUser}
//                 className="px-3 py-1.5 rounded-lg text-xs bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
//               >
//                 {loadingUser ? "Loading…" : "Load"}
//               </button>
//             </div>

//             {!staffUser && !loadingUser && (
//               <p className="text-[11px] text-slate-400">
//                 No user loaded yet.
//               </p>
//             )}

//             {staffUser && (
//               <div className="mt-3 border rounded-xl p-3 text-xs space-y-3">
//                 <div className="flex justify-between items-center">
//                   <span className="font-semibold text-slate-800">
//                     {staffUser.email}
//                   </span>
//                   <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
//                     {staffUser.role}
//                   </span>
//                 </div>

//                 <div className="flex justify-between text-[11px] text-slate-500">
//                   <span>
//                     Employee role:{" "}
//                     <span className="font-semibold">
//                       {staffUser.employeeRole || "—"}
//                     </span>
//                   </span>
//                   <span>
//                     Status:{" "}
//                     <span className="font-semibold">
//                       {staffUser.isActive ? "Active" : "Blocked"}
//                     </span>
//                   </span>
//                 </div>

//                 {staffUser.lockedUntil && (
//                   <div className="text-[11px] text-slate-500">
//                     Locked until:{" "}
//                     <span className="font-mono">
//                       {new Date(staffUser.lockedUntil).toLocaleString()}
//                     </span>
//                   </div>
//                 )}

//                 {/* Lock duration selector */}
//                 <div className="flex items-center gap-2 mt-1">
//                   <span className="text-[11px] text-slate-500">
//                     Lock duration:
//                   </span>
//                   <select
//                     className="border rounded-lg px-2 py-1 text-[11px]"
//                     value={lockMinutes}
//                     onChange={(e) => setLockMinutes(e.target.value)}
//                   >
//                     <option value="5">5 minutes</option>
//                     <option value="15">15 minutes</option>
//                     <option value="30">30 minutes</option>
//                     <option value="60">1 hour</option>
//                     <option value="permanent">Permanent</option>
//                   </select>
//                 </div>

//                 <div className="mt-3 flex flex-wrap gap-2 items-center">
//                   {staffUser.isActive ? (
//                     <button
//                       onClick={() => handleBlockUnblock(true)}
//                       disabled={saving}
//                       className="px-3 py-1 rounded-lg text-xs bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
//                     >
//                       Block user
//                     </button>
//                   ) : (
//                     <button
//                       onClick={() => handleBlockUnblock(false)}
//                       disabled={saving}
//                       className="px-3 py-1 rounded-lg text-xs bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
//                     >
//                       Unblock user
//                     </button>
//                   )}

//                   <button
//                     onClick={() => handlePromote("admin")}
//                     disabled={saving}
//                     className="px-3 py-1 rounded-lg text-xs border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
//                   >
//                     Promote to admin
//                   </button>

//                   <button
//                     onClick={() => handlePromote("superadmin")}
//                     disabled={saving}
//                     className="px-3 py-1 rounded-lg text-xs border border-amber-400 text-amber-700 hover:bg-amber-50 disabled:opacity-60"
//                   >
//                     Promote to superadmin
//                   </button>

//                   <button
//                     onClick={() => handleDemoteToCustomer()}
//                     disabled={saving}
//                     className="px-3 py-1 rounded-lg text-xs border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-60"
//                   >
//                     Revoke staff access
//                   </button>
//                 </div>
//               </div>
//             )}
//           </section>
//         </div>

//         {/* ALL STAFF / PRIVILEGED USERS */}
//         <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
//           <h2 className="text-sm font-semibold text-slate-800 mb-2">
//             All staff & super admins
//           </h2>
//           <p className="text-xs text-slate-500 mb-3">
//             List of all users with a staff or admin role. You can load them
//             above, or revoke staff access directly.
//           </p>

//           {loadingList ? (
//             <p className="text-[11px] text-slate-400">Loading staff list…</p>
//           ) : staffList.length === 0 ? (
//             <p className="text-[11px] text-slate-400">
//               No privileged users found.
//             </p>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="min-w-full text-[11px] text-left">
//                 <thead>
//                   <tr className="border-b bg-slate-50">
//                     <th className="px-2 py-1">Email</th>
//                     <th className="px-2 py-1">Role</th>
//                     <th className="px-2 py-1">Employee role</th>
//                     <th className="px-2 py-1">Status</th>
//                     <th className="px-2 py-1">Locked until</th>
//                     <th className="px-2 py-1 text-right">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {staffList.map((u) => (
//                     <tr key={u.id} className="border-b last:border-0">
//                       <td className="px-2 py-1">{u.email}</td>
//                       <td className="px-2 py-1">
//                         <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
//                           {u.role || "—"}
//                         </span>
//                       </td>
//                       <td className="px-2 py-1">
//                         {u.employeeRole || "—"}
//                       </td>
//                       <td className="px-2 py-1">
//                         {u.isActive ? (
//                           <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
//                             Active
//                           </span>
//                         ) : (
//                           <span className="inline-flex px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
//                             Blocked
//                           </span>
//                         )}
//                       </td>
//                       <td className="px-2 py-1">
//                         {u.lockedUntil
//                           ? new Date(u.lockedUntil).toLocaleString()
//                           : "—"}
//                       </td>
//                       <td className="px-2 py-1 text-right space-x-1">
//                         <button
//                           onClick={() => {
//                             setStaffUser(u);
//                             toast("Loaded into editor above", { icon: "👆" });
//                           }}
//                           className="px-2 py-0.5 rounded-lg border border-slate-300 hover:bg-slate-50"
//                         >
//                           Edit
//                         </button>
//                         <button
//                           onClick={() => handleDemoteToCustomer(u)}
//                           disabled={saving}
//                           className="px-2 py-0.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-60"
//                         >
//                           Revoke
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </section>
//       </div>
//     </AdminLayout>
//   );
// }
