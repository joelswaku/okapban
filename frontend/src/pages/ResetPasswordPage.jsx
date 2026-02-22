
// src/pages/ResetPasswordPage.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { resetPassword, loading } = useBankAuthStore();

  // read from URL ONLY
  const emailFromUrl = searchParams.get("email") || "";
  const tokenFromUrl = searchParams.get("token") || "";

  const [email, setEmail] = useState(emailFromUrl);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // keep local email in sync with URL param (and avoid React warning)
  useEffect(() => {
    setEmail(emailFromUrl);
  }, [emailFromUrl]);

  // If link is broken or expired → no email/token in URL
  if (!emailFromUrl || !tokenFromUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">
            This link is not valid
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            The password reset link is invalid or has expired. Please request a
            new one.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <Link
              to="/customer/forgot-password"
              className="inline-flex justify-center rounded-lg bg-emerald-600 text-white text-sm font-medium py-2.5 hover:bg-emerald-700"
            >
              Request new reset link
            </Link>
            <Link
              to="/customer/login"
              className="text-xs text-emerald-600 hover:text-emerald-700"
            >
              Back to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!password || password.length < 8) {
      alert("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    const ok = await resetPassword(emailFromUrl, tokenFromUrl, password);
    if (ok) {
      // after success → back to customer login
      navigate("/customer/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="mb-4 text-center">
          <h1 className="text-xl font-semibold text-slate-900">
            Choose a new password
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            This link expires in 1 hour for your security.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {/* read-only email */}
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Email
            </label>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-slate-50 text-slate-500"
              value={email}
              readOnly
            />
          </div>

          {/* new password */}
          <div>
            <label className="block text-xs font-medium text-slate-600">
              New password
            </label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Minimum 8 characters.
            </p>
          </div>

          {/* confirm password */}
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Confirm password
            </label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="Repeat your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-lg bg-emerald-600 text-white text-sm font-medium py-2.5 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Updating password…" : "Update password"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link
            to="/customer/login"
            className="text-[11px] text-emerald-600 hover:text-emerald-700"
          >
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

































// import React, { useState, useEffect } from "react";
// import { Link, useSearchParams, useNavigate } from "react-router-dom";
// import { useBankAuthStore } from "../store/useBankAuthStore";

// export default function ResetPasswordPage() {
//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();

//   const emailFromUrl = searchParams.get("email") || "";
//   const tokenFromUrl = searchParams.get("token") || "";

//   const { resetPassword, loading } = useBankAuthStore();

//   const [email, setEmail] = useState("");
//   const [token, setToken] = useState("");
//   const [password, setPassword] = useState("");

//   // ✅ SET STATE SAFELY
//   useEffect(() => {
//     setEmail(emailFromUrl);
//     setToken(tokenFromUrl);
//   }, [emailFromUrl, tokenFromUrl]);

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!password || password.length < 6) {
//       alert("Password must be at least 6 characters.");
//       return;
//     }

//     const ok = await resetPassword(email, token, password);
//     if (ok) {
//       navigate("/customer/login", { replace: true });
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
//       <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
//         <div className="mb-4 text-center">
//           <h1 className="text-xl font-semibold text-slate-900">
//             Choose a new password
//           </h1>
//           <p className="text-xs text-slate-500 mt-1">
//             This link expires in 1 hour for your security.
//           </p>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-4 text-sm">
//           <div>
//             <label className="block text-xs font-medium text-slate-600">
//               Email
//             </label>
//             <input
//               disabled
//               type="email"
//               className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 bg-gray-50 text-gray-500"
//               value={email}
//             />
//           </div>

//           <div>
//             <label className="block text-xs font-medium text-slate-600">
//               Reset token
//             </label>
//             <input
//               disabled
//               type="text"
//               className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 bg-gray-50 font-mono text-gray-500"
//               value={token}
//             />
//           </div>

//           <div>
//             <label className="block text-xs font-medium text-slate-600">
//               New password
//             </label>
//             <input
//               type="password"
//               placeholder="••••••••"
//               className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//             />
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full rounded-lg bg-emerald-600 text-white font-medium py-2.5 hover:bg-emerald-700 disabled:opacity-60"
//           >
//             {loading ? "Updating password…" : "Update password"}
//           </button>
//         </form>

//         <div className="mt-4 text-center">
//           <Link
//             to="/customer/login"
//             className="text-[11px] text-emerald-600 hover:text-emerald-700"
//           >
//             Back to login
//           </Link>
//         </div>
//       </div>
//     </div>
//   );
// }
