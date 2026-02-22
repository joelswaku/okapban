
// src/components/AdminOnlyRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function AdminOnlyRoute({ children }) {
  const { user, isLoggedIn, checkingAuth } = useBankAuthStore();

  if (checkingAuth) return null;

  if (!isLoggedIn || !user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role !== "admin" && user.role !== "superadmin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
























// // src/components/AdminOnlyRoute.jsx
// import React from "react";
// import { Navigate } from "react-router-dom";
// import { useBankAuthStore } from "../store/useBankAuthStore";

// export default function AdminOnlyRoute({ children }) {
//   const { user, isLoggedIn, checkingAuth } = useBankAuthStore();

//   if (checkingAuth) return null;

//   if (!isLoggedIn || !user) {
//     return <Navigate to="/login" replace />;
//   }

//   if (user.role !== "admin" && user.role !== "superadmin") {
//     // non-admin staff go back to dashboard
//     return <Navigate to="/admin" replace />;
//   }

//   return children;
// }



