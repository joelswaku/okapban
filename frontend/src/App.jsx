// src/App.jsx
import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import { useBankAuthStore } from "./store/useBankAuthStore";
import { useRateLimitStore } from "./store/useRateLimitStore";





// if you create a dedicated page later:
// CUSTOMER
import CustomerProtectedRoute from "./components/CustomerProtectedRoute";
import CustomerDashboardPage from "./pages/CustomerDashboardPage";
import CustomerAccountsPage from "./pages/CustomerAccountsPage";
import CustomerTransfersPage from "./pages/CustomerTransfersPage";
import CustomerBeneficiariesPage from "./pages/CustomerBeneficiariesPage";
import CustomerLoansPage from "./pages/CustomerLoansPage";
import CustomerProfilePage from "./pages/CustomerProfilePage";
import CustomerSecurityPage from "./pages/CustomerSecurityPage";  // or reuse profile section

import CustomerHomePage from "./pages/CustomerHomePage";
import CustomerSignupPage from "./pages/CustomerSignupPage";
import CustomerLoginPage from "./pages/CustomerLoginPage";
import CustomerCashPage from "./pages/CustomerCashPage";



import KycUploadPage from "./pages/KycUploadPage";



// STAFF (BACK-OFFICE)
import StaffLoginPage from "./pages/StaffLoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
//import ResetPasswordPage from "./pages/ResetPasswordPage";

import AdminDashboardPage from "./pages/AdminDashboard";
import AdminStaffPage from "./pages/AdminStaffPage";
import AdminSecurityPage from "./pages/AdminSecurityPage";
import AdminTransactionsPage from "./pages/AdminTransactionsPage";
import AdminCustomersPage from "./pages/AdminCustomersPage";
import AdminKycCenterPage from "./pages/AdminKycCenterPage";
import AdminCustomerDetailPage from "./pages/AdminCustomerDetailPage";
import AdminAuditPage from "./pages/AdminAuditPage";
import AdminOnlyRoute from "./components/AdminOnlyRoute";

import SuperAdminRoute from "./components/SuperAdminRoute";
import SuperAdminToolsPage from "./pages/SuperAdminToolsPage";


import StaffRoute from "./components/StaffRoute";




function RateLimitBanner() {
  const { rateLimited, message, reset } = useRateLimitStore();
  if (!rateLimited) return null;

  return (
    <div className="fixed bottom-4 inset-x-0 flex justify-center z-50">
      <div className="bg-amber-100 border border-amber-300 text-amber-800 px-4 py-2 rounded-xl shadow-sm text-xs flex items-center gap-3">
        <span>{message || "Too many requests. Please slow down."}</span>
        <button
          onClick={reset}
          className="text-amber-700 underline hover:text-amber-900"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

function AppInner() {
  const checkAuth = useBankAuthStore((s) => s.checkAuth);
  const checkingAuth = useBankAuthStore((s) => s.checkingAuth);

  useEffect(() => {
    checkAuth(true);
  }, [checkAuth]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-xs text-gray-500">Checking session…</div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        {/* ---------- CUSTOMER PUBLIC ---------- */}
      
        <Route path="/" element={<CustomerHomePage />} />
        <Route path="/signup" element={<CustomerSignupPage />} />
        <Route path="/login" element={<CustomerLoginPage />} />
        {/* ✅ Protected customer area */}
       {/* 
        
        */}
// App.jsx

  <Route path="/app/dashboard" element={<CustomerDashboardPage />} />
  <Route path="/app/profile" element={<CustomerProfilePage />} />
  <Route path="/app/security" element={<CustomerSecurityPage />} />
  <Route path="/app/accounts" element={<CustomerAccountsPage />} />
  <Route path="/app/transfers" element={<CustomerTransfersPage />} />
  <Route path="/app/beneficiaries" element={<CustomerBeneficiariesPage />} />
  <Route path="/app/loans" element={<CustomerLoansPage />} />
  <Route path="/app/kyc" element={<KycUploadPage />} />

        
        {/* ---------- CUSTOMER PROTECTED ---------- */}
        <Route path="/app/cash" element={<CustomerCashPage />} />


  {/* Customer portal */}
        {/* ---------- STAFF AUTH (BACK-OFFICE) ---------- */}
        <Route path="/admin/login" element={<StaffLoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />


        {/* ---------- STAFF DASHBOARD ---------- */}
        <Route
          path="/admin"
          element={
            <StaffRoute>
              <AdminDashboardPage />
            </StaffRoute>
          }
        />

        <Route
          path="/admin/staff"
          element={
            <AdminOnlyRoute>
              <AdminStaffPage />
            </AdminOnlyRoute>
          }
        />
<Route
  path="/reset-password"
  element={<ResetPasswordPage />}
/>

        <Route
          path="/admin/security"
          element={
            <AdminOnlyRoute>
              <AdminSecurityPage />
            </AdminOnlyRoute>
          }
        />

        <Route
          path="/admin/transactions"
          element={
            <AdminOnlyRoute>
              <AdminTransactionsPage />
            </AdminOnlyRoute>
          }
        />



        <Route
          path="/admin/customers"
          element={
            <StaffRoute>
              <AdminCustomersPage />
            </StaffRoute>
          }
        />

        <Route
          path="/admin/customers/:id"
          element={
            <StaffRoute>
              <AdminCustomerDetailPage />
            </StaffRoute>
          }
        />

        <Route
          path="/admin/kyc"
          element={
            <AdminOnlyRoute>
              <AdminKycCenterPage />
            </AdminOnlyRoute>
          }
        />

        <Route
          path="/admin/super-tools"
          element={
            <SuperAdminRoute>
              <SuperAdminToolsPage />
            </SuperAdminRoute>
          }
        />

        <Route
          path="/admin/audit"
          element={
            <SuperAdminRoute>
              <AdminAuditPage />
            </SuperAdminRoute>
          }
        />

        {/* Fallback: send to customer login by default */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>

      <RateLimitBanner />
      <Toaster position="top-right" />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  );
}
