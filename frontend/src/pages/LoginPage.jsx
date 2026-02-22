// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login, loading, user } = useBankAuthStore(); // ✅ must expose user

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const ok = await login(email, password);
    if (!ok) return;

    // ✅ if redirected from protected page, go back there
    const from = location.state?.from;
    if (from) return navigate(from, { replace: true });

    // ✅ otherwise role-based home
    const er = user?.employeeRole; // teller/manager/support/admin/superadmin

    if (er === "teller") return navigate("/admin/teller", { replace: true });
    if (er === "manager") return navigate("/admin/manager", { replace: true });
    if (er === "support") return navigate("/admin/support", { replace: true });
    if (er === "admin") return navigate("/admin", { replace: true });
    if (er === "superadmin") return navigate("/admin/super", { replace: true });

    // fallback
    navigate("/admin", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="mb-4 text-center">
          <div className="text-xs uppercase tracking-[0.2em] text-emerald-600">
            OKAPI BACK-OFFICE
          </div>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">
            Staff Login
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Teller, manager, admin or support can sign in here.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Work email
            </label>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="you@okapi.com"
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-600">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-[11px] text-emerald-600 hover:text-emerald-700"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-1 inline-flex items-center justify-center rounded-lg bg-emerald-600 text-white text-sm font-medium py-2.5 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-[11px] text-slate-400 text-center">
          This portal is for Okapi staff only. Customer app will be separate.
        </p>
      </div>
    </div>
  );
}


















// // src/pages/LoginPage.jsx
// import React, { useState } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { useBankAuthStore } from "../store/useBankAuthStore";

// export default function LoginPage() {
//   const navigate = useNavigate();
//   const location = useLocation();
//   const from = location.state?.from || "/admin";

//   const { login, loading } = useBankAuthStore();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const ok = await login(email, password);
//     if (ok) {
//       navigate(from, { replace: true });
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
//       <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
//         <div className="mb-4 text-center">
//           <div className="text-xs uppercase tracking-[0.2em] text-emerald-600">
//             OKAPI BACK-OFFICE
//           </div>
//           <h1 className="mt-1 text-xl font-semibold text-slate-900">
//             Staff Login
//           </h1>
//           <p className="text-xs text-slate-500 mt-1">
//             Teller, manager, admin or support can sign in here.
//           </p>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-4 text-sm">
//           <div>
//             <label className="block text-xs font-medium text-slate-600">
//               Work email
//             </label>
//             <input
//               type="email"
//               className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
//               placeholder="you@okapi.com"
//               value={email}
//               onChange={(e) => setEmail(e.target.value.trim())}
//             />
//           </div>

//           <div>
//             <div className="flex items-center justify-between">
//               <label className="block text-xs font-medium text-slate-600">
//                 Password
//               </label>
//               <Link
//                 to="/forgot-password"
//                 className="text-[11px] text-emerald-600 hover:text-emerald-700"
//               >
//                 Forgot password?
//               </Link>
//             </div>
//             <input
//               type="password"
//               className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
//               placeholder="••••••••"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//             />
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full mt-1 inline-flex items-center justify-center rounded-lg bg-emerald-600 text-white text-sm font-medium py-2.5 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
//           >
//             {loading ? "Signing in..." : "Sign in"}
//           </button>
//         </form>

//         <p className="mt-4 text-[11px] text-slate-400 text-center">
//           This portal is for Okapi staff only. Customer app will be separate.
//         </p>
//       </div>
//     </div>
//   );
// }
