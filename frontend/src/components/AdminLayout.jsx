// src/components/AdminLayout.jsx
import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

const navItems = [
  {
    label: "Dashboard",
    path: "/admin",
    roles: ["admin", "manager", "teller", "support", "superadmin"],
  },
  {
    label: "Customers",
    path: "/admin/customers",
    roles: ["admin", "superadmin"],
  },
  {
    label: "Staff",
    path: "/admin/staff",
    roles: ["admin", "superadmin"],
  },
  {
    label: "Security",
    path: "/admin/security",
    roles: ["admin", "superadmin"],
  },
  {
    label: "Transactions",
    path: "/admin/transactions",
    roles: ["admin", "superadmin"],
  },
  {
    label: "KYC center",
    path: "/admin/kyc",
    roles: ["admin", "manager", "support", "superadmin"],
  },

  // ⭐ SUPERADMIN ONLY
  {
    label: "Super admin tools",
    path: "/admin/super-tools",
    roles: ["superadmin"],
  },
  {
    label: "Audit logs",
    path: "/admin/audit",
    roles: ["superadmin"],
  },
];

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useBankAuthStore();
  const role = user?.role;
  const isSuperAdmin = role === "superadmin";

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 bg-slate-900 text-slate-50">
        <div className="px-5 py-4 border-b border-slate-800">
          <div className="text-xs tracking-[0.2em] uppercase text-emerald-400">
            Okapi
          </div>
          <div className="text-lg font-semibold mt-1">Staff Console</div>

          {isSuperAdmin && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-amber-500/15 border border-amber-400/60 px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                Superadmin
              </span>
            </div>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 text-sm">
          {navItems
            .filter((item) => !item.roles || item.roles.includes(role))
            .map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                    active
                      ? "bg-emerald-500/15 text-emerald-200"
                      : "text-slate-200 hover:bg-slate-800/80"
                  }`}
                >
                  <span>{item.label}</span>

                  {/* small tag for superadmin menu items */}
                  {item.roles?.length === 1 &&
                    item.roles[0] === "superadmin" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-amber-300 text-amber-200 bg-amber-500/10">
                        SUPER
                      </span>
                    )}
                </Link>
              );
            })}
        </nav>

        <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-300 flex flex-col gap-1">
          <div>{user?.email}</div>
          <div className="text-slate-500">
            Role:{" "}
            <span className="font-semibold">
              {user?.role || "unknown"}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="mt-2 inline-flex items-center justify-center rounded-lg border border-slate-600 px-3 py-1 hover:bg-slate-800 text-xs"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-4 md:px-6">
          <div className="md:hidden text-sm font-semibold text-slate-800">
            Okapi Staff Console
          </div>
          <div className="hidden md:block" />
          <div className="text-[11px] text-slate-500 flex items-center gap-2">
            <span>{user?.email}</span>
            <span
              className={`px-2 py-0.5 rounded-full border text-[10px] uppercase tracking-wide ${
                isSuperAdmin
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-100"
              }`}
            >
              {isSuperAdmin ? "Superadmin" : user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 px-3 md:px-6 py-4">{children}</main>
      </div>
    </div>
  );
}
