
// src/pages/CustomerSecurityPage.jsx
import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";
import { useCustomerSecurityStore } from "../store/customerSecurityStore";

export default function CustomerSecurityPage() {
  const { events, fetchLoginEvents, loading } = useCustomerSecurityStore();
  const [lastActivity, setLastActivity] = useState(null);
  const [lastError, setLastError] = useState(null);

  useEffect(() => {
    fetchLoginEvents({ page: 1, limit: 20 }); // /customer/security/login-events

    const loadLastActivity = async () => {
      try {
        const res = await axios.get("/customer/security/last-activity"); // /api/customer/security/last-activity
        setLastActivity(res.data?.lastEvent || null);
      } catch (err) {
        console.error("Last activity error:", err);
        setLastError(
          err.response?.data?.message || "Failed to load last activity"
        );
      }
    };
    loadLastActivity();
  }, [fetchLoginEvents]);

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">
            Security & activity
          </h1>
          <p className="text-xs text-slate-400">
            Review recent logins, devices, and suspicious activity.
          </p>
        </div>

        {/* Last activity */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-sm font-semibold text-slate-100 mb-3">
            Last successful login
          </h2>
          {lastError ? (
            <p className="text-xs text-rose-400">{lastError}</p>
          ) : !lastActivity ? (
            <p className="text-xs text-slate-500">No successful logins yet.</p>
          ) : (
            <div className="text-xs text-slate-200 space-y-1">
              <p>
                <span className="text-slate-400">When: </span>
                {new Date(lastActivity.createdAt).toLocaleString()}
              </p>
              <p>
                <span className="text-slate-400">IP: </span>
                {lastActivity.ipAddress || "Unknown"}
              </p>
              <p>
                <span className="text-slate-400">Device: </span>
                {lastActivity.userAgent?.slice(0, 80) || "Unknown device"}
              </p>
              {lastActivity.suspiciousReason && (
                <p className="text-amber-300">
                  Suspicious: {lastActivity.suspiciousReason}
                </p>
              )}
            </div>
          )}
        </div>

        {/* All login events */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-sm font-semibold text-slate-100 mb-3">
            Login & security events
          </h2>

          {loading ? (
            <p className="text-xs text-slate-400">Loading events…</p>
          ) : events.length === 0 ? (
            <p className="text-xs text-slate-500">
              No security events found yet.
            </p>
          ) : (
            <ul className="space-y-2 text-xs max-h-96 overflow-y-auto">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
                >
                  <div>
                    <div className="font-medium text-slate-100">
                      {ev.isSuccessful ? "Login successful" : "Login failed"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(ev.createdAt).toLocaleString()} •{" "}
                      {ev.ipAddress || "Unknown IP"}
                    </div>
                    {ev.suspiciousReason && (
                      <div className="text-[11px] text-amber-300 mt-1">
                        {ev.suspiciousReason}
                      </div>
                    )}
                  </div>
                  <div className="text-right text-[11px] text-slate-400 max-w-[180px] truncate">
                    {ev.userAgent}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}






















// import React, { useEffect } from "react";
// import CustomerLayout from "../components/CustomerLayout";
// import { useCustomerSecurityStore } from "../store/customerSecurityStore";
// import { Shield, AlertTriangle, CheckCircle2 } from "lucide-react";

// function badgeForEvent(e) {
//   if (!e) return { label: "Unknown", className: "bg-slate-900 text-slate-300" };

//   if (e.isSuccessful) {
//     if (e.suspiciousReason === "new_device") {
//       return {
//         label: "New device",
//         className: "bg-amber-50/5 text-amber-300 border border-amber-400/40",
//       };
//     }
//     return {
//       label: "Successful",
//       className: "bg-emerald-50/5 text-emerald-300 border border-emerald-400/40",
//     };
//   }

//   // failed events
//   const suspicious = e.suspiciousReason || "failed";

//   if (
//     suspicious.includes("locked") ||
//     suspicious.includes("unknown") ||
//     suspicious.includes("ip_mismatch")
//   ) {
//     return {
//       label: "Suspicious",
//       className: "bg-rose-50/5 text-rose-300 border border-rose-400/40",
//     };
//   }

//   return {
//     label: "Failed",
//     className: "bg-slate-900 text-slate-200 border border-slate-600/60",
//   };
// }

// export default function CustomerSecurityPage() {
//   const { events, total, loading, error, fetchLoginEvents, resetError, } =
//     useCustomerSecurityStore();

//   useEffect(() => {
//     fetchLoginEvents({ page: 1, limit: 20 });
//   }, [fetchLoginEvents]);

//   const latest = events[0];
//   const latestBadge = badgeForEvent(latest);

//   const lastDeviceLabel = latest
//     ? `${latest.ipAddress || "Unknown IP"} • ${
//         latest.userAgent?.slice(0, 40) || "Device"
//       }`
//     : "No recent activity";

//   return (
//     <CustomerLayout>
//       <div className="space-y-5">
//         {/* header */}
//         <div className="flex items-start justify-between gap-3">
//           <div className="flex items-center gap-2">
//             <div className="h-8 w-8 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center">
//               <Shield size={18} className="text-emerald-300" />
//             </div>
//             <div>
//               <h1 className="text-xl font-semibold text-slate-50">
//                 Security & devices
//               </h1>
//               <p className="text-xs text-slate-400">
//                 Review logins, devices and suspicious sign-in attempts.
//               </p>
//             </div>
//           </div>

//           {latest && (
//             <div className="hidden sm:flex flex-col items-end text-[11px]">
//               <span className="text-slate-400 mb-1">Last active device</span>
//               <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700">
//                 <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
//                 <span className="text-slate-100 font-medium">
//                   {lastDeviceLabel}
//                 </span>
//               </div>
//             </div>
//           )}
//         </div>

//         {/* summary cards */}
//         <div className="grid sm:grid-cols-3 gap-4 text-xs">
//           <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
//             <div className="flex items-center justify-between">
//               <span className="text-slate-400">Last sign-in</span>
//               {latest && (
//                 <span
//                   className={`px-2 py-0.5 rounded-full text-[10px] ${latestBadge.className}`}
//                 >
//                   {latestBadge.label}
//                 </span>
//               )}
//             </div>
//             <div className="mt-2 text-slate-100 text-sm font-semibold">
//               {latest
//                 ? new Date(latest.createdAt).toLocaleString()
//                 : "No logins yet"}
//             </div>
//             <div className="mt-1 text-[11px] text-slate-500">
//               {latest ? lastDeviceLabel : "When you log in, it will show here."}
//             </div>
//           </div>

//           <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
//             <div className="flex items-center justify-between">
//               <span className="text-slate-400">Events tracked</span>
//               <CheckCircle2 size={14} className="text-emerald-300" />
//             </div>
//             <div className="mt-2 text-slate-100 text-sm font-semibold">
//               {total || 0}
//             </div>
//             <div className="mt-1 text-[11px] text-slate-500">
//               All successful and failed logins are recorded for your safety.
//             </div>
//           </div>

//           <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
//             <div className="flex items-center justify-between">
//               <span className="text-slate-400">Suspicious alerts</span>
//               <AlertTriangle size={14} className="text-amber-300" />
//             </div>
//             <div className="mt-2 text-slate-100 text-sm font-semibold">
//               {
//                 events.filter(
//                   (e) =>
//                     !e.isSuccessful &&
//                     (e.suspiciousReason?.includes("locked") ||
//                       e.suspiciousReason?.includes("unknown") ||
//                       e.suspiciousReason?.includes("ip_mismatch"))
//                 ).length
//               }
//             </div>
//             <div className="mt-1 text-[11px] text-slate-500">
//               We’ll email you when we detect logins from new devices or
//               locations.
//             </div>
//           </div>
//         </div>

//         {/* error */}
//         {error && (
//           <div
//             className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/40 rounded-lg px-3 py-2 cursor-pointer"
//             onClick={resetError}
//           >
//             {error}
//           </div>
//         )}

//         {/* events table */}
//         <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs">
//           <div className="flex items-center justify-between mb-3">
//             <div>
//               <h2 className="text-sm font-semibold text-slate-100">
//                 Login history
//               </h2>
//               <p className="text-[11px] text-slate-500">
//                 Showing last {events.length} events
//               </p>
//             </div>
//           </div>

//           {loading ? (
//             <div className="text-slate-400 text-xs">Loading activity…</div>
//           ) : events.length === 0 ? (
//             <div className="text-slate-400 text-xs">
//               No security events recorded yet.
//             </div>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full text-left border-collapse">
//                 <thead>
//                   <tr className="border-b border-slate-800 text-[11px] text-slate-400">
//                     <th className="py-2 pr-3">Date</th>
//                     <th className="py-2 pr-3">Result</th>
//                     <th className="py-2 pr-3">IP</th>
//                     <th className="py-2 pr-3">Device</th>
//                     <th className="py-2 pr-3">Reason</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {events.map((e) => {
//                     const badge = badgeForEvent(e);
//                     return (
//                       <tr
//                         key={e.id}
//                         className="border-b border-slate-900/70 last:border-0"
//                       >
//                         <td className="py-2 pr-3 text-[11px] text-slate-200">
//                           {new Date(e.createdAt).toLocaleString()}
//                         </td>
//                         <td className="py-2 pr-3">
//                           <span
//                             className={`inline-flex px-2 py-0.5 rounded-full text-[10px] ${badge.className}`}
//                           >
//                             {badge.label}
//                           </span>
//                         </td>
//                         <td className="py-2 pr-3 text-[11px] text-slate-300">
//                           {e.ipAddress || "—"}
//                         </td>
//                         <td className="py-2 pr-3 text-[11px] text-slate-400">
//                           {e.userAgent?.slice(0, 60) || "—"}
//                         </td>
//                         <td className="py-2 pr-3 text-[11px] text-slate-400">
//                           {e.suspiciousReason || (e.isSuccessful ? "ok" : "failed")}
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </div>
//     </CustomerLayout>
//   );
// }
