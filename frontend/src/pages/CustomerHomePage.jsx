// src/pages/CustomerHomePage.jsx
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";
import { useCustomerSecurityStore } from "../store/customerSecurityStore";

export default function CustomerHomePage() {
  const { isLoggedIn, user, customer, account } = useBankAuthStore();
  const {
    events,
    fetchLoginEvents,
    loading: loadingEvents,
  } = useCustomerSecurityStore();

  // Load last login event for badge when user is logged in
  useEffect(() => {
    if (isLoggedIn && user?.id) {
      // just fetch first page with 1 item
      fetchLoginEvents({ page: 1, limit: 1 });
    }
  }, [isLoggedIn, user?.id, fetchLoginEvents]);

  const lastEvent = events && events.length > 0 ? events[0] : null;

  const displayName =
    customer?.firstName ||
    user?.email?.split("@")[0] ||
    "Okapi customer";

  const balanceFormatted =
    typeof account?.currentBalance === "number"
      ? account.currentBalance.toLocaleString("en-US", {
          style: "currency",
          currency: account.currency || "USD",
        })
      : "$0.00";

  const maskedAccount =
    account?.accountNumber
      ? "•••• " + account.accountNumber.slice(-4)
      : "Pending account";

  // ---------- HEADER (common) ----------
  const Header = () => (
    <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-xl bg-emerald-500 flex items-center justify-center text-xs font-bold">
            OK
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Okapi Bank</span>
            <span className="text-[10px] text-emerald-300 uppercase tracking-[0.22em]">
              DIGITAL FIRST
            </span>
          </div>
        </div>

        <nav className="hidden sm:flex items-center gap-6 text-xs text-slate-300">
          <button className="hover:text-white">Features</button>
          <button className="hover:text-white">Pricing</button>
          <button className="hover:text-white">Security</button>
        </nav>

        <div className="flex items-center gap-2">
          {!isLoggedIn && (
            <>
              {/* 🔓 Public state: show customer login + open account */}
              <Link
                to="/customer-login"
                className="text-xs text-slate-300 hover:text-white"
              >
                Customer login
              </Link>
              <Link
                to="/signup"
                className="hidden sm:inline-flex text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              >
                Open an account
              </Link>
            </>
          )}

          {isLoggedIn && (
            <Link
              to="/customer/profile"
              className="inline-flex items-center text-xs px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 hover:bg-slate-800"
            >
              <span className="mr-2 h-6 w-6 rounded-full bg-emerald-600 flex items-center justify-center text-[10px] font-semibold">
                {displayName.charAt(0).toUpperCase()}
              </span>
              My profile
            </Link>
          )}
        </div>
      </div>
    </header>
  );

  // ---------- LOGGED-IN DASHBOARD ----------
  if (isLoggedIn && user?.role === "customer") {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-50">
        <Header />

        <main className="max-w-5xl mx-auto px-4 pt-8 pb-16 space-y-8">
          {/* Greeting + security badge */}
          <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.26em] text-emerald-300 mb-2">
                WELCOME BACK
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold text-slate-50">
                Hi {displayName}, here&apos;s your{" "}
                <span className="text-emerald-400">Okapi overview</span>.
              </h1>
              <p className="mt-2 text-xs text-slate-400 max-w-md">
                Manage your accounts, transfers, cards and loans – all in one
                place.
              </p>
            </div>

            <div className="text-[11px] text-right">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-900 border border-slate-700">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-slate-300">
                  {loadingEvents
                    ? "Checking your last device…"
                    : lastEvent
                    ? `Last active: ${lastEvent.ipAddress || "Unknown IP"}`
                    : "First login on this device"}
                </span>
              </div>
              {lastEvent?.userAgent && (
                <div className="mt-1 text-[10px] text-slate-500 line-clamp-1 max-w-xs ml-auto">
                  {lastEvent.userAgent}
                </div>
              )}
            </div>
          </section>

          {/* Account summary + quick actions */}
          <section className="grid md:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
            {/* Main account card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-5 shadow-xl">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[11px] text-slate-400">
                    Primary account
                  </div>
                  <div className="text-xl font-semibold mt-1">
                    {balanceFormatted}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {maskedAccount} •{" "}
                    <span className="uppercase">
                      {account?.currency || "USD"}
                    </span>
                  </div>
                </div>
                <div className="h-9 w-9 rounded-2xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-900 shadow-md">
                  OK
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 text-[11px]">
                <Link
                  to="/customer/accounts"
                  className="rounded-xl bg-slate-800 py-2 text-center text-slate-50 hover:bg-slate-700"
                >
                  View accounts
                </Link>
                <Link
                  to="/customer/transfers"
                  className="rounded-xl bg-slate-800 py-2 text-center text-slate-50 hover:bg-slate-700"
                >
                  Make transfer
                </Link>
                <Link
                  to="/customer/cards"
                  className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 py-2 text-center hover:bg-emerald-500/20"
                >
                  Cards
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-[11px] text-slate-400">
                <Link to="/customer/beneficiaries" className="hover:text-slate-100">
                  • Manage beneficiaries
                </Link>
                <Link to="/customer/loans" className="hover:text-slate-100">
                  • View loans
                </Link>
                <Link to="/customer/kyc" className="hover:text-slate-100">
                  • Verify my identity (KYC)
                </Link>
                <Link to="/customer/security" className="hover:text-slate-100">
                  • Security & devices
                </Link>
              </div>
            </div>

            {/* Right side: quick panels */}
            <div className="space-y-4">
              {/* Recent activity placeholder (later you hook real transactions) */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-slate-50">
                    Recent activity
                  </h2>
                  <Link
                    to="/customer/transactions"
                    className="text-[11px] text-emerald-300 hover:text-emerald-200"
                  >
                    View all
                  </Link>
                </div>
                <div className="space-y-2 text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Incoming transfer · Payroll</span>
                    <span className="text-emerald-300">+ $1,200.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Card purchase · Groceries</span>
                    <span className="text-red-300">− $85.40</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Internal transfer · Savings</span>
                    <span className="text-emerald-300">+ $150.00</span>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-500">
                    (Hook this to your real <code>Transactions</code> endpoint
                    later.)
                  </p>
                </div>
              </div>

              {/* Security CTA */}
              <div className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-4 text-[11px]">
                <h3 className="text-sm font-semibold text-slate-50 mb-1">
                  Security tip
                </h3>
                <p className="text-slate-300">
                  Keep your account safe by reviewing your login devices and
                  enabling alerts.
                </p>
                <Link
                  to="/customer/security"
                  className="inline-flex mt-3 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
                >
                  Open security center
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // ---------- PUBLIC MARKETING STATE (NOT LOGGED IN) ----------
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <Header />

      {/* Hero */}
      <main className="max-w-5xl mx-auto px-4 pt-12 pb-16">
        <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-emerald-300 mb-3">
              BETTER BANKING, BUILT FOR YOU
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-slate-50">
              Everyday banking with{" "}
              <span className="text-emerald-400">zero monthly fees</span>.
            </h1>
            <p className="mt-3 text-sm text-slate-300 max-w-md">
              Open your Okapi checking account in minutes, get a virtual card
              instantly, and manage everything from your phone.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-sm font-semibold hover:bg-emerald-400"
              >
                Open an account
              </Link>
              <button className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-700 text-sm text-slate-100 hover:bg-slate-900">
                View benefits
              </button>
            </div>

            <div className="mt-4 text-[11px] text-slate-400">
              Funds held at partner banks • 24/7 support • Real-time transfers.
            </div>
          </div>

          {/* Right side – image + card preview */}
          <div className="relative">
            <div className="absolute -top-6 -left-4 h-24 w-24 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="absolute -bottom-10 -right-6 h-24 w-24 rounded-full bg-cyan-500/20 blur-3xl" />

            <div className="relative space-y-4">
              {/* 🔹 Phone/app image (replace src with your real asset) */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
                <img
                  src="/images/okapi-phone.png"
                  alt="Okapi mobile app preview"
                  className="w-full h-48 object-cover"
                />
              </div>

              {/* Card-style account preview */}
              <div className="relative bg-slate-900 rounded-3xl border border-slate-700 shadow-2xl p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      Okapi Checking
                    </div>
                    <div className="text-xl font-semibold mt-1">
                      $5,152.60
                    </div>
                  </div>
                  <div className="h-8 w-8 rounded-2xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-900">
                    OK
                  </div>
                </div>

                <div className="mt-6 text-[11px] text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Available balance</span>
                    <span className="text-slate-100">$5,152.60</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Last deposit</span>
                    <span>$1,200 · Payroll</span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-2 text-[11px]">
                  <button className="rounded-xl bg-slate-800 py-2 text-slate-50">
                    Add money
                  </button>
                  <button className="rounded-xl bg-slate-800 py-2 text-slate-50">
                    Transfer
                  </button>
                  <button className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 py-2">
                    Get card
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
