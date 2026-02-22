// src/components/SuperAdminRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useBankAuthStore } from "../store/useBankAuthStore";

export default function SuperAdminRoute({ children }) {
  const user = useBankAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "superadmin") {
    // not allowed → send them to dashboard
    return <Navigate to="/admin" replace />;
  }

  return children;
}


//
