// src/components/StaffRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

const STAFF_ROLES = ["teller", "manager", "admin", "support", "superadmin"];

function StaffRoute({ children }) {
  const location = useLocation();
  const { user, isLoggedIn, checkingAuth } = useBankAuthStore();

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-xs text-gray-500">Checking session…</div>
      </div>
    );
  }

  const role = user?.role;

  // not logged in or not staff → go to staff login
  if (!isLoggedIn || !user || !STAFF_ROLES.includes(role)) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname || "/admin" }}
      />
    );
  }

  return children;
}

export default StaffRoute;























// // src/components/StaffRoute.jsx
// import React from "react";
// import { Navigate, useLocation } from "react-router-dom";
// import { useBankAuthStore } from "../store/useBankAuthStore";

// // include superadmin as staff
// const STAFF_ROLES = ["teller", "manager", "admin", "support", "superadmin"];

// export default function StaffRoute({ children }) {
//   const location = useLocation();
//   const { user, isLoggedIn, checkingAuth } = useBankAuthStore();

//   if (checkingAuth) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-slate-50">
//         <div className="text-xs text-gray-500">Checking session…</div>
//       </div>
//     );
//   }

//   const role = user?.role;

//   if (!isLoggedIn || !user || !STAFF_ROLES.includes(role)) {
//     return (
//       <Navigate
//         to="/login"
//         replace
//         state={{ from: location.pathname || "/admin" }}
//       />
//     );
//   }

//   return children;
// }

