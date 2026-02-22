// src/pages/CustomerForgotPasswordPage.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function ForgotPasswordPage() {
  const { requestPasswordReset, loading } = useBankAuthStore();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const result = await requestPasswordReset(email);

      // 🔥 handle both: boolean OR { ok: true }
      const success = result === true || result?.ok;

      if (success) {
        setSent(true);
      } else {
        alert("Could not send reset email. Please try again.");
      }
    } catch (err) {
      console.error("forgot password error:", err);
      alert("Something went wrong. Please try again.");
    }
  };

  // ✅ Success screen after click
  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow border border-slate-200 p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">
            Check your email
          </h1>

          <p className="text-sm text-slate-600 mt-2">
            We sent a password reset link to:
          </p>

          <p className="mt-2 font-medium text-slate-900">{email}</p>

          <p className="mt-4 text-xs text-slate-500">
            The link expires in <strong>1 hour</strong>. If you don’t see it,
            check your spam or junk folder.
          </p>

          <Link
            to="/customer/login"
            className="mt-6 inline-block text-emerald-600 hover:text-emerald-700 text-sm"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  // 🔁 Initial form
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h1 className="text-xl font-semibold text-slate-900 text-center">
          Reset password
        </h1>
        <p className="text-xs text-slate-500 text-center mt-1">
          Enter your email and we’ll send you a secure reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm mt-4">
          <label className="block text-xs font-medium text-slate-600">
            Email address
          </label>
          <input
            type="email"
            placeholder="you@example.com"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <button
            type="submit"
            disabled={loading || !email}
            className="w-full bg-emerald-600 text-white rounded-lg py-2.5 font-medium hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>

        <div className="mt-4 text-center">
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
