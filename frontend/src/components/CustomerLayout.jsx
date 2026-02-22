
import React, { useMemo } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  PiggyBank,
  Users,
  Shield,
  User,
  LogOut,
} from "lucide-react";
import { useBankAuthStore } from "../store/useBankAuthStore";

const navItems = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/accounts", label: "Accounts", icon: CreditCard },
  { to: "/app/transfers", label: "Transfers", icon: ArrowLeftRight },
  { to: "/app/beneficiaries", label: "Beneficiaries", icon: Users },
  { to: "/app/loans", label: "Loans", icon: PiggyBank },
  { to: "/app/security", label: "Security", icon: Shield },
  { to: "/app/profile", label: "Profile", icon: User },
  { to: "/app/cash", label: "Cash", icon: ArrowLeftRight },

];

export default function CustomerLayout({ children }) {
  const { customer, user, logout } = useBankAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const activePath = location.pathname;

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/customer-login", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const displayName = useMemo(() => {
    return customer?.firstName || user?.email || "Customer";
  }, [customer, user]);

  const displayNumber = useMemo(() => {
    return customer?.customerNumber || "Okapi user";
  }, [customer]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex">
      {/* LEFT SIDEBAR (desktop) */}
      <aside className="hidden md:flex md:w-60 xl:w-64 flex-col border-r border-slate-900 bg-slate-950/95">
        <div className="px-4 py-4 border-b border-slate-900 flex items-center gap-2">
          <div className="h-8 w-8 rounded-2xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-950">
            OK
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Okapi Bank</span>
            <span className="text-[10px] text-emerald-300 uppercase tracking-[0.22em]">
              CUSTOMER
            </span>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-1 text-xs">
          {navItems.map(({ to, label, icon: Icon }) => {
            const isActive = activePath === to || activePath.startsWith(to + "/");
            return (
              <NavLink
                key={to}
                to={to}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition ${
                  isActive
                    ? "bg-slate-900 text-emerald-300 ring-1 ring-emerald-500/10"
                    : "text-slate-300 hover:bg-slate-900/70 hover:text-white"
                }`}
              >
                <Icon size={16} className={isActive ? "text-emerald-300" : "text-slate-400"} />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-slate-900 text-[11px] flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="font-medium">{displayName}</span>
            <span className="text-slate-400">{displayNumber}</span>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-20 border-b border-slate-900 bg-slate-950/95 backdrop-blur">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-950">
              OK
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">Okapi</span>
              <span className="text-[10px] text-emerald-300">Banking</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-300">{customer?.firstName || "You"}</span>
            <button
              onClick={handleLogout}
              className="h-7 w-7 rounded-full bg-slate-900 flex items-center justify-center text-slate-200 hover:bg-slate-800"
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-0">
        <div className="md:px-6 md:py-6 px-4 pt-24 pb-24 md:pb-6 md:pt-6 max-w-6xl mx-auto">
          {children}
        </div>
      </main>

      {/* ✅ MOBILE BOTTOM NAV (real bank style) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-900 bg-slate-950/95 backdrop-blur">
        <div className="grid grid-cols-5">
          {[
            navItems[0], // dashboard
            navItems[1], // accounts
            navItems[2], // transfers
            navItems[4], // loans
            navItems[6], // profile
          ].map(({ to, label, icon: Icon }) => {
            const isActive = activePath === to || activePath.startsWith(to + "/");
            return (
              <NavLink
                key={to}
                to={to}
                className={`py-2 flex flex-col items-center justify-center gap-1 text-[10px] ${
                  isActive ? "text-emerald-300" : "text-slate-400"
                }`}
              >
                <Icon size={18} />
                <span className="leading-none">{label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}














// import React from "react";
// import { NavLink, useNavigate, useLocation } from "react-router-dom";
// import {
//   LayoutDashboard,
//   CreditCard,
//   ArrowLeftRight,
//   PiggyBank,
//   Users,
//   Shield,
//   User,
//   LogOut,
// } from "lucide-react";
// import { useBankAuthStore } from "../store/useBankAuthStore";

// const navItems = [
//   { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
//   { to: "/app/accounts", label: "Accounts", icon: CreditCard },
//   { to: "/app/transfers", label: "Transfers", icon: ArrowLeftRight },
//   { to: "/app/beneficiaries", label: "Beneficiaries", icon: Users },
//   { to: "/app/loans", label: "Loans", icon: PiggyBank },
//   { to: "/app/security", label: "Security", icon: Shield },
//   { to: "/app/profile", label: "Profile", icon: User },
// ];

// export default function CustomerLayout({ children }) {
//   const { customer, user, logout } = useBankAuthStore();
//   const navigate = useNavigate();
//   const location = useLocation();

//   const handleLogout = async () => {
//     try {
//       await logout(); // your store already has logout hitting /auth/logout
//       navigate("/customer-login", { replace: true });
//     } catch (err) {
//       console.error("Logout error:", err);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-slate-950 text-slate-50 flex">
//       {/* LEFT SIDEBAR (desktop) */}
//       <aside className="hidden md:flex md:w-60 xl:w-64 flex-col border-r border-slate-900 bg-slate-950/95">
//         <div className="px-4 py-4 border-b border-slate-900 flex items-center gap-2">
//           <div className="h-8 w-8 rounded-2xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-950">
//             OK
//           </div>
//           <div className="flex flex-col leading-tight">
//             <span className="text-sm font-semibold">Okapi Bank</span>
//             <span className="text-[10px] text-emerald-300 uppercase tracking-[0.22em]">
//               CUSTOMER
//             </span>
//           </div>
//         </div>

//         <nav className="flex-1 px-2 py-3 space-y-1 text-xs">
//           {navItems.map(({ to, label,  }) => {
//             const isActive = location.pathname.startsWith(to);
//             return (
//               <NavLink
//                 key={to}
//                 to={to}
//                 className={`flex items-center gap-2 px-3 py-2 rounded-xl transition ${
//                   isActive
//                     ? "bg-slate-900 text-emerald-300"
//                     : "text-slate-300 hover:bg-slate-900/70 hover:text-white"
//                 }`}
//               >
                
//                 <span>{label}</span>
//               </NavLink>
//             );
//           })}
//         </nav>

//         <div className="px-3 py-3 border-t border-slate-900 text-[11px] flex items-center justify-between gap-2">
//           <div className="flex flex-col">
//             <span className="font-medium">
//               {customer?.firstName || user?.email || "Customer"}
//             </span>
//             <span className="text-slate-400">
//               {customer?.customerNumber || "Okapi user"}
//             </span>
//           </div>
//           <button
//             onClick={handleLogout}
//             className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-slate-900 text-slate-200 hover:bg-slate-800"
//           >
//             <LogOut size={16} />
//           </button>
//         </div>
//       </aside>

//       {/* MOBILE TOP BAR */}
//       <header className="md:hidden fixed top-0 left-0 right-0 z-20 border-b border-slate-900 bg-slate-950/95 backdrop-blur">
//         <div className="px-4 py-3 flex items-center justify-between">
//           <div className="flex items-center gap-2">
//             <div className="h-7 w-7 rounded-xl bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-950">
//               OK
//             </div>
//             <div className="flex flex-col leading-tight">
//               <span className="text-sm font-semibold">Okapi</span>
//               <span className="text-[10px] text-emerald-300">Banking</span>
//             </div>
//           </div>
//           <div className="flex items-center gap-2 text-[11px]">
//             <span className="text-slate-300">
//               {customer?.firstName || "You"}
//             </span>
//             <button
//               onClick={handleLogout}
//               className="h-7 w-7 rounded-full bg-slate-900 flex items-center justify-center text-slate-200"
//             >
//               <LogOut size={14} />
//             </button>
//           </div>
//         </div>

//         {/* simple horizontal nav for mobile */}
//         <div className="flex overflow-x-auto border-t border-slate-900 bg-slate-950/95">
//           {navItems.map(({ to, label }) => {
//             const isActive = location.pathname.startsWith(to);
//             return (
//               <NavLink
//                 key={to}
//                 to={to}
//                 className={`px-3 py-2 text-[11px] whitespace-nowrap ${
//                   isActive
//                     ? "text-emerald-300 border-b border-emerald-400"
//                     : "text-slate-400"
//                 }`}
//               >
//                 {label}
//               </NavLink>
//             );
//           })}
//         </div>
//       </header>

//       {/* MAIN CONTENT */}
//       <main className="flex-1 md:ml-0">
//         <div className="md:px-6 md:py-6 px-4 pt-24 pb-6 md:pt-6 max-w-6xl mx-auto">
//           {children}
//         </div>
//       </main>
//     </div>
//   );
// }
