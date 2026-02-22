// src/pages/AdminCustomerDetailPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";
import { useAdminStore } from "../store/adminStore";

export default function AdminCustomerDetailPage() {
  const { id } = useParams(); // ✅ customerId from URL
  const navigate = useNavigate();
  const { fetchKycCenter } = useAdminStore();
  //can use id to load customer details
  // ✅ CASH OPS (Deposit / Withdraw)
  const [cashOps, setCashOps] = useState({
    mode: "deposit", // deposit | withdraw
    accountNumber: "",
    amount: "",
    description: "",
  });
  const [savingCashOps, setSavingCashOps] = useState(false);

  const submitCashOps = async (e) => {
    e.preventDefault();
    if (!cashOps.accountNumber) return toast.error("Select an account");
    if (!cashOps.amount || Number(cashOps.amount) <= 0)
      return toast.error("Enter valid amount");

    const url =
      cashOps.mode === "deposit"
        ? "/admin/teller/deposit"
        : "/admin/teller/withdraw";

    try {
      setSavingCashOps(true);

      await axios.post(url, {
        accountNumber: cashOps.accountNumber,
        amount: Number(cashOps.amount),
        description:
          cashOps.description ||
          (cashOps.mode === "deposit" ? "Cash deposit" : "Cash withdrawal"),
      });

      toast.success(
        cashOps.mode === "deposit" ? "Deposit successful ✅" : "Withdrawal successful ✅"
      );

      setCashOps((p) => ({ ...p, amount: "", description: "" }));

      // ✅ refresh customer overview (accounts + recent tx)
      await refreshAll();
      scrollTo(accountsRef);
    } catch (err) {
      console.error("Cash ops error:", err);
      toast.error(err.response?.data?.message || "Cash operation failed");
    } finally {
      setSavingCashOps(false);
    }
  };


  // anchors for quick actions (no extra pages)
  const accountsRef = useRef(null);
  const loansRef = useRef(null);
  const txRef = useRef(null);

  // MAIN
  const [customer, setCustomer] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [loans, setLoans] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // EDIT
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    addressLine1: "",
    city: "",
    country: "",
    kycStatus: "",
    riskRating: "",
  });

  // KYC DOC (optional)
  const [kycDoc, setKycDoc] = useState({
    documentType: "carte_electeur",
    documentNumber: "",
    issueDate: "",
    expiryDate: "",
  });
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);

  // SECURITY
  const [securityEvents, setSecurityEvents] = useState([]);
  const [lastActivity, setLastActivity] = useState(null);
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const [showAllSecurity, setShowAllSecurity] = useState(false);

  // DOCUMENT HISTORY (✅ show only 1, rest in toggle)
  const [docHistory, setDocHistory] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [showAllDocs, setShowAllDocs] = useState(false);

  // LOANS: record payment box + payment history
  const [payment, setPayment] = useState({
    loanId: "",
    amount: "",
    paymentMethod: "cash",
    paymentDate: "",
    principalComponent: "",
    interestComponent: "",
    accountId: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);
  const [loanPayments, setLoanPayments] = useState([]);
  const [loadingLoanPayments, setLoadingLoanPayments] = useState(false);

  // LOANS: create loan (teller creates => pending)
  const [newLoan, setNewLoan] = useState({
    loanType: "",
    amount: "",
    interestRate: "",
    termMonths: "",
    accountId: "",
    branchId: "",
    startDate: "",
    endDate: "",
  });
  const [creatingLoan, setCreatingLoan] = useState(false);

  // ✅ UI toggles (you asked)
  const [showCreateLoan, setShowCreateLoan] = useState(false);
  const [showRecordPayment, setShowRecordPayment] = useState(false);

  const fullName = useMemo(() => {
    if (!customer) return "Customer";
    return (
      customer.fullName ||
      `${customer.firstName || ""} ${customer.lastName || ""}`.trim() ||
      "Customer"
    );
  }, [customer]);

  // -------------------------
  // helpers
  // -------------------------
  const uploadImage = async (file) => {
    const fd = new FormData();
    fd.append("file", file);

    const res = await axios.post("/upload/image", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return res.data?.url || res.data?.secure_url;
  };

  const scrollTo = (ref) => {
    const el = ref?.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const loadOverview = async () => {
    const res = await axios.get(`/admin/customers/${id}/overview`);
    const data = res.data || {};
    return {
      customer: data.customer || null,
      accounts: data.accounts || [],
      loans: data.loans || [],
      recentTransactions: data.recentTransactions || [],
    };
  };

  const refreshAll = async () => {
    const o = await loadOverview();
    setCustomer(o.customer);
    setAccounts(o.accounts);
    setLoans(o.loans);
    setRecentTransactions(o.recentTransactions);
  };

  const loadSecurity = async () => {
    setLoadingSecurity(true);
    try {
      const [eventsRes, lastRes] = await Promise.all([
        axios.get(`/admin/customers/${id}/security/login-events`, {
          params: { page: 1, limit: 10 },
        }),
        axios.get(`/admin/customers/${id}/security/last-activity`),
      ]);

      setSecurityEvents(eventsRes.data?.events || []);
      setLastActivity(lastRes.data?.lastEvent || null);
    } catch (err) {
      console.error("Security load error:", err);
      setSecurityEvents([]);
      setLastActivity(null);
    } finally {
      setLoadingSecurity(false);
    }
  };

  const loadDocuments = async () => {
    setLoadingDocs(true);
    try {
      const res = await axios.get(`/admin/customers/${id}/documents`);
      setDocHistory(res.data?.documents || []);
    } catch (err) {
      console.error("Document history load error:", err);
      setDocHistory([]);
    } finally {
      setLoadingDocs(false);
    }
  };

  const loadLoanPayments = async (loanId) => {
    if (!loanId) return;
    setLoadingLoanPayments(true);
    try {
      const res = await axios.get(`/admin/loans/${loanId}/payments`);
      setLoanPayments(res.data?.payments || []);
    } catch (err) {
      console.error("Loan payments load error:", err);
      setLoanPayments([]);
    } finally {
      setLoadingLoanPayments(false);
    }
  };

  // -------------------------
  // initial load
  // -------------------------
  useEffect(() => {
    // ✅ Default selected account for cash ops
    const firstAcc = (accounts || [])[0];
    if (firstAcc?.accountNumber) {
      setCashOps((p) => ({ ...p, accountNumber: firstAcc.accountNumber }));
    }

    const run = async () => {
      try {
        setLoading(true);

        const { customer, accounts, loans, recentTransactions } =
          await loadOverview();

        if (!customer) {
          toast.error("Customer not found");
          navigate("/admin/customers");
          return;
        }

        setCustomer(customer);
        setAccounts(accounts);
        setLoans(loans);
        setRecentTransactions(recentTransactions);

        setForm({
          firstName: customer.firstName || "",
          lastName: customer.lastName || "",
          email: customer.email || "",
          phone: customer.phone || "",
          dateOfBirth: customer.dateOfBirth
            ? customer.dateOfBirth.substring(0, 10)
            : "",
          addressLine1: customer.addressLine1 || "",
          city: customer.city || "",
          country: customer.country || "",
          kycStatus: customer.kycStatus || "",
          riskRating: customer.riskRating || "",
        });

        loadSecurity();
        loadDocuments();
      } catch (err) {
        console.error("Failed to load overview", err);
        toast.error(err.response?.data?.message || "Failed to load overview");
      } finally {
        setLoading(false);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // -------------------------
  // handlers
  // -------------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleKycDocChange = (e) => {
    const { name, value } = e.target;
    setKycDoc((prev) => ({ ...prev, [name]: value }));
  };

  const handleCancelEdit = () => {
    if (!customer) return;
    setIsEditing(false);

    setForm({
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      email: customer.email || "",
      phone: customer.phone || "",
      dateOfBirth: customer.dateOfBirth
        ? customer.dateOfBirth.substring(0, 10)
        : "",
      addressLine1: customer.addressLine1 || "",
      city: customer.city || "",
      country: customer.country || "",
      kycStatus: customer.kycStatus || "",
      riskRating: customer.riskRating || "",
    });

    setKycDoc({
      documentType: "carte_electeur",
      documentNumber: "",
      issueDate: "",
      expiryDate: "",
    });
    setFrontFile(null);
    setBackFile(null);
  };

  // ✅ ONE BUTTON: save profile + optional doc
  const handleSaveAll = async (e) => {
    e.preventDefault();
    if (!customer) return;

    try {
      setSaving(true);

      await axios.patch(`/admin/customers/${Number(id)}/profile`, {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth || null,
        addressLine1: form.addressLine1,
        city: form.city,
        country: form.country,
        kycStatus: form.kycStatus || undefined,
        riskRating: form.riskRating || undefined,
      });

      if (frontFile) {
        const frontImageUrl = await uploadImage(frontFile);
        const backImageUrl = backFile ? await uploadImage(backFile) : null;

        await axios.post("/admin/kyc/documents", {
          customerId: Number(id),
          documentType: kycDoc.documentType,
          documentNumber: kycDoc.documentNumber || null,
          issueDate: kycDoc.issueDate || null,
          expiryDate: kycDoc.expiryDate || null,
          frontImageUrl,
          backImageUrl,
        });

        try {
          await fetchKycCenter();
        } catch (err) {
          console.warn("fetchKycCenter failed:", err?.message);
        }

        setKycDoc({
          documentType: "carte_electeur",
          documentNumber: "",
          issueDate: "",
          expiryDate: "",
        });
        setFrontFile(null);
        setBackFile(null);
      }

      toast.success("Saved all changes ✅");
      setIsEditing(false);

      await refreshAll();
      loadDocuments();
      loadSecurity();
    } catch (err) {
      console.error("Save all error:", err);
      toast.error(err.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  // Loans: approve
  const approveLoan = async (loanId) => {
    try {
      await axios.patch(`/admin/loans/${loanId}/approve`);
      toast.success("Loan approved ✅");
      await refreshAll();
    } catch (err) {
      console.error("approveLoan error:", err);
      toast.error(err.response?.data?.message || "Approve failed");
    }
  };

  // Loans: create loan
  const createLoan = async (e) => {
    e.preventDefault();
    if (!newLoan.loanType) return toast.error("Loan type is required");
    if (!newLoan.amount) return toast.error("Amount is required");
    if (!newLoan.interestRate) return toast.error("Interest rate is required");
    if (!newLoan.termMonths) return toast.error("Term months is required");

    try {
      setCreatingLoan(true);

      await axios.post(`/admin/customers/${Number(id)}/loans`, {
        loanType: newLoan.loanType.trim(),
        amount: Number(newLoan.amount),
        interestRate: Number(newLoan.interestRate),
        termMonths: Number(newLoan.termMonths),
        accountId: newLoan.accountId ? Number(newLoan.accountId) : null,
        branchId: newLoan.branchId ? Number(newLoan.branchId) : null,
        startDate: newLoan.startDate || null,
        endDate: newLoan.endDate || null,
      });

      toast.success("Loan created (pending) ✅");
      setNewLoan({
        loanType: "",
        amount: "",
        interestRate: "",
        termMonths: "",
        accountId: "",
        branchId: "",
        startDate: "",
        endDate: "",
      });

      setShowCreateLoan(false); // ✅ auto close after submit
      await refreshAll();
      scrollTo(loansRef);
    } catch (err) {
      console.error("createLoan error:", err);
      toast.error(err.response?.data?.message || "Failed to create loan");
    } finally {
      setCreatingLoan(false);
    }
  };

  // Loans: payment box
  const submitPayment = async (e) => {
    e.preventDefault();
    if (!payment.loanId) return toast.error("Choose a loan");
    if (!payment.amount) return toast.error("Enter amount");

    try {
      setSavingPayment(true);

      await axios.post(`/admin/loans/${payment.loanId}/payments`, {
        amount: Number(payment.amount),
        paymentMethod: payment.paymentMethod,
        paymentDate: payment.paymentDate || null,
        accountId: payment.accountId ? Number(payment.accountId) : null,
        principalComponent: payment.principalComponent
          ? Number(payment.principalComponent)
          : null,
        interestComponent: payment.interestComponent
          ? Number(payment.interestComponent)
          : null,
      });

      toast.success("Payment recorded ✅");

      await refreshAll();
      await loadLoanPayments(Number(payment.loanId));

      setPayment((p) => ({
        ...p,
        amount: "",
        paymentDate: "",
        principalComponent: "",
        interestComponent: "",
      }));

      // ✅ optional: close after submit (bank-like)
      // setShowRecordPayment(false);
    } catch (err) {
      console.error("submitPayment error:", err);
      toast.error(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSavingPayment(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-sm text-gray-500">Loading customer…</div>
      </AdminLayout>
    );
  }

  if (!customer) {
    return (
      <AdminLayout>
        <div className="text-sm text-red-500">Customer not found.</div>
      </AdminLayout>
    );
  }

  const visibleSecurity = showAllSecurity
    ? securityEvents
    : securityEvents.slice(0, 2);

  const visibleDocs = showAllDocs ? docHistory : docHistory.slice(0, 1);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{fullName}</h1>
            <p className="text-xs text-gray-500">
              Customer #{customer.customerNumber} • Created{" "}
              {customer.createdAt
                ? new Date(customer.createdAt).toLocaleDateString()
                : "—"}
            </p>
          </div>

          <button
            onClick={() => navigate("/admin/customers")}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            Back to customers
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
          {/* LEFT */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">
                  Customer profile
                </h2>
                <p className="text-xs text-gray-500">
                  View or update contact details and personal information.
                </p>
              </div>

              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Edit information
                </button>
              )}
            </div>

            {/* VIEW MODE */}
            {!isEditing && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <Field label="First name" value={customer.firstName} />
                <Field label="Last name" value={customer.lastName} />
                <Field label="Email" value={customer.email} />
                <Field label="Phone" value={customer.phone} />
                <Field
                  label="Date of birth"
                  value={
                    customer.dateOfBirth
                      ? new Date(customer.dateOfBirth).toLocaleDateString()
                      : "—"
                  }
                />
                <Field label="Address" value={customer.addressLine1} />
                <Field label="City" value={customer.city} />
                <Field label="Country" value={customer.country} />
              </div>
            )}

            {/* EDIT MODE */}
            {isEditing && (
              <form
                onSubmit={handleSaveAll}
                className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
              >
                <Input
                  label="First name"
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                />
                <Input
                  label="Last name"
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                />
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                />
                <Input
                  label="Phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                />
                <Input
                  label="Date of birth"
                  name="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                />
                <Input
                  label="Address"
                  name="addressLine1"
                  value={form.addressLine1}
                  onChange={handleChange}
                />
                <Input
                  label="City"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                />
                <Input
                  label="Country"
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                />
                <Input
                  label="KYC status"
                  name="kycStatus"
                  value={form.kycStatus}
                  onChange={handleChange}
                />
                <Input
                  label="Risk rating"
                  name="riskRating"
                  value={form.riskRating}
                  onChange={handleChange}
                />

                {/* Optional doc inputs */}
                <div className="md:col-span-2 mt-4 rounded-2xl border border-dashed border-emerald-200 p-4">
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Update identity document (optional)
                    </h3>
                    <p className="text-xs text-slate-500">
                      If you pick a front image, it will be sent as{" "}
                      <span className="font-semibold">pending</span> when saving.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Document type
                      </label>
                      <select
                        name="documentType"
                        value={kycDoc.documentType}
                        onChange={handleKycDocChange}
                        className="w-full border rounded-md px-2 py-2 text-xs"
                      >
                        <option value="carte_electeur">Carte d’électeur</option>
                        <option value="passeport">Passeport</option>
                        <option value="permis_conduire">
                          Permis de conduire
                        </option>
                        <option value="carte_identite">Carte d’identité</option>
                        <option value="autre">Autre</option>
                      </select>
                    </div>

                    <Input
                      label="Document number"
                      name="documentNumber"
                      value={kycDoc.documentNumber}
                      onChange={handleKycDocChange}
                      placeholder="AB1234567"
                    />
                    <Input
                      label="Issue date"
                      name="issueDate"
                      type="date"
                      value={kycDoc.issueDate}
                      onChange={handleKycDocChange}
                    />
                    <Input
                      label="Expiry date"
                      name="expiryDate"
                      type="date"
                      value={kycDoc.expiryDate}
                      onChange={handleKycDocChange}
                    />

                    <div>
                      <label className="block text-[11px] text-gray-500 mb-1">
                        Front image (required to send)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setFrontFile(e.target.files?.[0] || null)
                        }
                        className="w-full text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-gray-500 mb-1">
                        Back image (optional)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setBackFile(e.target.files?.[0] || null)
                        }
                        className="w-full text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* One save button */}
                <div className="md:col-span-2 flex justify-end gap-2 mt-4">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 text-gray-600"
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {saving ? "Saving…" : "Save all changes"}
                  </button>
                </div>
              </form>
            )}

            {/* In-page sections */}
            <div className="mt-6 space-y-4">
              {/* Accounts */}
              <section ref={accountsRef} className="border-t pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  Accounts
                </h3>
                {accounts.length === 0 ? (
                  <p className="text-xs text-gray-500">No accounts.</p>
                ) : (
                  <div className="space-y-2">
                    {accounts.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between text-xs border rounded-xl px-3 py-2 bg-gray-50"
                      >
                        <div className="text-gray-700">
                          <div className="font-medium">
                            {a.accountType} • {a.accountNumber}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {a.status || a.accountStatus} • {a.currency}
                          </div>
                        </div>
                        <div className="text-gray-900 font-semibold">
                          {Number(a.currentBalance || a.balance || 0).toFixed(2)}{" "}
                          {a.currency || "USD"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Loans */}
              <section ref={loansRef} className="border-t pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-900">Loans</h3>

                  <button
                    type="button"
                    onClick={() => setShowCreateLoan((s) => !s)}
                    className="text-[11px] px-2 py-1 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  >
                    {showCreateLoan ? "Hide form" : "Create loan"}
                  </button>
                </div>

                {/* ✅ click to open */}
                {showCreateLoan && (
                  <div className="mb-3 rounded-xl border border-gray-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          Create a loan (teller)
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Creates loan as <b>pending</b>. Manager/Admin approves.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowCreateLoan(false)}
                        className="text-[11px] text-gray-500 hover:text-gray-700"
                      >
                        ✕
                      </button>
                    </div>

                    <form
                      onSubmit={createLoan}
                      className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
                    >
                      <Input
                        label="Loan type"
                        name="loanType"
                        value={newLoan.loanType}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, loanType: e.target.value }))
                        }
                        placeholder="personal_loan"
                      />
                      <Input
                        label="Amount"
                        name="amount"
                        type="number"
                        step="0.01"
                        value={newLoan.amount}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, amount: e.target.value }))
                        }
                        placeholder="1000"
                      />
                      <Input
                        label="Interest rate (%)"
                        name="interestRate"
                        type="number"
                        step="0.01"
                        value={newLoan.interestRate}
                        onChange={(e) =>
                          setNewLoan((p) => ({
                            ...p,
                            interestRate: e.target.value,
                          }))
                        }
                        placeholder="5.5"
                      />
                      <Input
                        label="Term (months)"
                        name="termMonths"
                        type="number"
                        value={newLoan.termMonths}
                        onChange={(e) =>
                          setNewLoan((p) => ({
                            ...p,
                            termMonths: e.target.value,
                          }))
                        }
                        placeholder="12"
                      />
                      <Input
                        label="AccountId (optional)"
                        name="accountId"
                        type="number"
                        value={newLoan.accountId}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, accountId: e.target.value }))
                        }
                        placeholder="Customer account id"
                      />
                      <Input
                        label="BranchId (optional)"
                        name="branchId"
                        type="number"
                        value={newLoan.branchId}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, branchId: e.target.value }))
                        }
                        placeholder="1"
                      />
                      <Input
                        label="Start date (optional)"
                        name="startDate"
                        type="date"
                        value={newLoan.startDate}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, startDate: e.target.value }))
                        }
                      />
                      <Input
                        label="End date (optional)"
                        name="endDate"
                        type="date"
                        value={newLoan.endDate}
                        onChange={(e) =>
                          setNewLoan((p) => ({ ...p, endDate: e.target.value }))
                        }
                      />

                      <div className="md:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          disabled={creatingLoan}
                          className="px-3 py-2 text-xs rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {creatingLoan ? "Creating…" : "Create loan"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Loans list */}
                {loans.length === 0 ? (
                  <p className="text-xs text-gray-500">No loans.</p>
                ) : (
                  <div className="space-y-2">
                    {loans.map((l) => (
                      <div
                        key={l.id}
                        className="flex items-start justify-between gap-3 text-xs border rounded-xl px-3 py-2 bg-gray-50"
                      >
                        <div className="text-gray-700">
                          <div className="font-medium">
                            {l.loanType} • {l.status}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Rate: {Number(l.interestRate || 0)}% • Term:{" "}
                            {l.termMonths || "—"} mo
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Principal:{" "}
                            {Number(l.principalAmount || l.amount || 0).toFixed(2)}{" "}
                            • Paid: {Number(l.totalPaid || 0).toFixed(2)} •
                            Outstanding:{" "}
                            {Number(l.outstandingBalance || 0).toFixed(2)}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <span className="text-gray-900 font-semibold">
                            {Number(l.principalAmount || l.amount || 0).toFixed(2)}
                          </span>

                          {String(l.status).toLowerCase() === "pending" && (
                            <button
                              type="button"
                              onClick={() => approveLoan(l.id)}
                              className="text-[11px] px-2 py-1 rounded-md border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent transactions */}
              <section ref={txRef} className="border-t pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  Recent transactions
                </h3>
                {recentTransactions.length === 0 ? (
                  <p className="text-xs text-gray-500">No recent transactions.</p>
                ) : (
                  <div className="space-y-2">
                    {recentTransactions.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between text-xs border rounded-xl px-3 py-2 bg-gray-50"
                      >
                        <div className="text-gray-700">
                          <div className="font-medium">
                            {t.type || t.transactionType} • {t.accountNumber}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">
                            {t.description || t.reference || "—"} •{" "}
                            {t.createdAt ? new Date(t.createdAt).toLocaleString() : "—"}
                          </div>
                        </div>
                        <div className="text-gray-900 font-semibold">
                          {Number(t.amount || 0).toFixed(2)} {t.currency || "USD"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* RIGHT */}
          <div className="space-y-4">
            {/* At a glance + quick actions */}
            {/* ✅ Cash operations (Deposit / Withdraw) */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Cash operations
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Deposit / withdraw for customer account (creates transaction + audit log).
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCashOps((p) => ({ ...p, mode: "deposit" }))}
                    className={`text-[11px] px-2 py-1 rounded-lg border ${
                      cashOps.mode === "deposit"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    Deposit
                  </button>

                  <button
                    type="button"
                    onClick={() => setCashOps((p) => ({ ...p, mode: "withdraw" }))}
                    className={`text-[11px] px-2 py-1 rounded-lg border ${
                      cashOps.mode === "withdraw"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    Withdraw
                  </button>
                </div>
              </div>

              <form onSubmit={submitCashOps} className="mt-3 space-y-3">
                <div>
                  <label className="block text-[11px] text-gray-500 mb-1">
                    Account
                  </label>
                  <select
                    value={cashOps.accountNumber}
                    onChange={(e) =>
                      setCashOps((p) => ({ ...p, accountNumber: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white"
                  >
                    <option value="">Select an account…</option>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.accountNumber}>
                        {a.accountType} • {a.accountNumber} • {a.currency}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-500 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cashOps.amount}
                    onChange={(e) =>
                      setCashOps((p) => ({ ...p, amount: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    placeholder="100.00"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-500 mb-1">
                    Description (optional)
                  </label>
                  <input
                    value={cashOps.description}
                    onChange={(e) =>
                      setCashOps((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    placeholder={
                      cashOps.mode === "deposit" ? "Cash deposit" : "Cash withdrawal"
                    }
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingCashOps}
                    className="px-3 py-2 text-xs rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {savingCashOps
                      ? "Processing…"
                      : cashOps.mode === "deposit"
                      ? "Deposit"
                      : "Withdraw"}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 text-xs">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                At a glance
              </h3>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">KYC status</span>
                  <span className="text-gray-800">
                    {customer.kycStatus || "pending"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Risk rating</span>
                  <span className="text-gray-800">
                    {customer.riskRating || "low"}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t pt-3">
                <p className="text-[11px] font-semibold text-gray-600 mb-2">
                  Quick actions
                </p>

                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => scrollTo(accountsRef)}
                    className="text-left text-xs text-blue-600 hover:text-blue-800"
                  >
                    View accounts
                  </button>
                  <button
                    onClick={() => scrollTo(loansRef)}
                    className="text-left text-xs text-blue-600 hover:text-blue-800"
                  >
                    View loans
                  </button>
                  <button
                    onClick={() => scrollTo(txRef)}
                    className="text-left text-xs text-blue-600 hover:text-blue-800"
                  >
                    View transactions
                  </button>
                </div>
              </div>
            </div>

            {/* ✅ Record a payment (click to open/close) */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Record a payment
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-1">
                    If total paid ≥ principal, loan becomes <b>closed</b>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRecordPayment((s) => !s)}
                  className="text-[11px] px-2 py-1 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                >
                  {showRecordPayment ? "Hide" : "Record payment"}
                </button>
              </div>

              {showRecordPayment && (
                <>
                  <form onSubmit={submitPayment} className="mt-3 space-y-3">
                    <div>
                      <label className="block text-[11px] text-gray-500 mb-1">
                        Loan
                      </label>
                      <select
                        value={payment.loanId}
                        onChange={(e) => {
                          const loanId = e.target.value;
                          setPayment((p) => ({ ...p, loanId }));
                          setLoanPayments([]);
                          if (loanId) loadLoanPayments(Number(loanId));
                        }}
                        className="w-full border rounded-lg px-2 py-2 text-xs"
                      >
                        <option value="">Select a loan…</option>
                        {loans.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.loanType} • #{l.id} • {l.status}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          Amount
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={payment.amount}
                          onChange={(e) =>
                            setPayment((p) => ({ ...p, amount: e.target.value }))
                          }
                          className="w-full border rounded-lg px-2 py-2 text-xs"
                          placeholder="100.00"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          Method
                        </label>
                        <select
                          value={payment.paymentMethod}
                          onChange={(e) =>
                            setPayment((p) => ({
                              ...p,
                              paymentMethod: e.target.value,
                            }))
                          }
                          className="w-full border rounded-lg px-2 py-2 text-xs"
                        >
                          <option value="cash">Cash</option>
                          <option value="card">Card</option>
                          <option value="internal_transfer">Internal transfer</option>
                          <option value="external_transfer">External transfer</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          Payment date (optional)
                        </label>
                        <input
                          type="datetime-local"
                          value={payment.paymentDate}
                          onChange={(e) =>
                            setPayment((p) => ({
                              ...p,
                              paymentDate: e.target.value,
                            }))
                          }
                          className="w-full border rounded-lg px-2 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          AccountId (optional)
                        </label>
                        <input
                          type="number"
                          value={payment.accountId}
                          onChange={(e) =>
                            setPayment((p) => ({ ...p, accountId: e.target.value }))
                          }
                          className="w-full border rounded-lg px-2 py-2 text-xs"
                          placeholder="Used if internal transfer"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-gray-500 mb-1">
                            Principal (optional)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={payment.principalComponent}
                            onChange={(e) =>
                              setPayment((p) => ({
                                ...p,
                                principalComponent: e.target.value,
                              }))
                            }
                            className="w-full border rounded-lg px-2 py-2 text-xs"
                            placeholder="80.00"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-gray-500 mb-1">
                            Interest (optional)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={payment.interestComponent}
                            onChange={(e) =>
                              setPayment((p) => ({
                                ...p,
                                interestComponent: e.target.value,
                              }))
                            }
                            className="w-full border rounded-lg px-2 py-2 text-xs"
                            placeholder="20.00"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingPayment}
                        className="px-3 py-2 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {savingPayment ? "Saving…" : "Record payment"}
                      </button>
                    </div>
                  </form>

                  {/* Payment history */}
                  <div className="mt-4 border-t pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-semibold text-gray-600">
                        Payment history
                      </p>
                      {payment.loanId && (
                        <button
                          type="button"
                          onClick={() => loadLoanPayments(Number(payment.loanId))}
                          className="text-[11px] text-blue-600 hover:text-blue-800"
                          disabled={loadingLoanPayments}
                        >
                          {loadingLoanPayments ? "Refreshing…" : "Refresh"}
                        </button>
                      )}
                    </div>

                    {!payment.loanId ? (
                      <p className="text-[11px] text-gray-500">
                        Select a loan to view payments.
                      </p>
                    ) : loadingLoanPayments ? (
                      <p className="text-[11px] text-gray-500">Loading…</p>
                    ) : loanPayments.length === 0 ? (
                      <p className="text-[11px] text-gray-500">No payments yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {loanPayments.slice(0, 5).map((p) => (
                          <div
                            key={p.id}
                            className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-2"
                          >
                            <div className="flex justify-between text-[11px]">
                              <span className="text-gray-800 font-semibold">
                                {Number(p.amount || 0).toFixed(2)}
                              </span>
                              <span className="text-gray-500">
                                {p.paymentDate
                                  ? new Date(p.paymentDate).toLocaleString()
                                  : p.createdAt
                                  ? new Date(p.createdAt).toLocaleString()
                                  : "—"}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-600 mt-1">
                              Method: {p.paymentMethod || "—"}
                              {p.accountId ? ` • AccountId: ${p.accountId}` : ""}
                            </div>
                          </div>
                        ))}
                        {loanPayments.length > 5 && (
                          <p className="text-[11px] text-gray-500">
                            Showing 5 of {loanPayments.length}.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Security activity */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  Security activity
                </h3>
                <button
                  onClick={loadSecurity}
                  className="text-[11px] text-blue-600 hover:text-blue-800"
                  disabled={loadingSecurity}
                >
                  {loadingSecurity ? "Refreshing…" : "Refresh"}
                </button>
              </div>

              {loadingSecurity ? (
                <p className="text-[11px] text-gray-500 mt-2">Loading…</p>
              ) : (
                <>
                  <div className="mt-3">
                    <p className="text-[11px] text-gray-500">
                      Last successful login
                    </p>
                    {lastActivity ? (
                      <div className="text-[11px] text-gray-700 space-y-1 mt-1">
                        <div>
                          {new Date(lastActivity.createdAt).toLocaleString()}
                        </div>
                        <div>IP: {lastActivity.ipAddress || "Unknown"}</div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-gray-500 mt-1">No activity.</p>
                    )}
                  </div>

                  <div className="mt-4 border-t pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-semibold text-gray-600">
                        Recent login events
                      </p>

                      {securityEvents.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setShowAllSecurity((s) => !s)}
                          className="text-[11px] text-blue-600 hover:text-blue-800"
                        >
                          {showAllSecurity ? "Hide" : "Show more"}
                        </button>
                      )}
                    </div>

                    {securityEvents.length === 0 ? (
                      <p className="text-[11px] text-gray-500">No events.</p>
                    ) : (
                      <div className="space-y-2">
                        {visibleSecurity.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-2"
                          >
                            <div className="flex justify-between text-[11px]">
                              <span
                                className={
                                  ev.isSuccessful ? "text-emerald-700" : "text-rose-700"
                                }
                              >
                                {ev.isSuccessful ? "✅ Success" : "❌ Failed"}
                              </span>
                              <span className="text-gray-500">
                                {new Date(ev.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-600 mt-1">
                              {ev.ipAddress || "Unknown IP"}
                              {ev.suspiciousReason ? ` • ${ev.suspiciousReason}` : ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Document history (show 1 + toggle) */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  Document history
                </h3>
                <div className="flex items-center gap-2">
                  {docHistory.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDocs((s) => !s)}
                      className="text-[11px] text-blue-600 hover:text-blue-800"
                    >
                      {showAllDocs ? "Hide" : "Show more"}
                    </button>
                  )}
                  <button
                    onClick={loadDocuments}
                    className="text-[11px] text-blue-600 hover:text-blue-800"
                    disabled={loadingDocs}
                  >
                    {loadingDocs ? "Refreshing…" : "Refresh"}
                  </button>
                </div>
              </div>

              {loadingDocs ? (
                <p className="text-[11px] text-gray-500 mt-2">Loading…</p>
              ) : docHistory.length === 0 ? (
                <p className="text-[11px] text-gray-500 mt-2">
                  No documents found.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {visibleDocs.map((d) => {
                    const reviewedAt =
                      d.reviewedAt || d.verifiedAt || d.updatedAt || null;
                    const reviewer =
                      d.reviewedByEmail ||
                      (d.verifiedByEmployeeId
                        ? `Employee #${d.verifiedByEmployeeId}`
                        : null);

                    return (
                      <div
                        key={d.id}
                        className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-semibold text-gray-800">
                            {d.documentType || "Document"}
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full border ${statusStyle(
                              d.status
                            )}`}
                          >
                            {d.status || "pending"}
                          </span>
                        </div>

                        <div className="text-[11px] text-gray-600 mt-1">
                          {d.documentNumber ? `#${d.documentNumber} • ` : ""}
                          {d.createdAt ? new Date(d.createdAt).toLocaleString() : "—"}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {d.frontImageUrl && (
                            <a
                              href={d.frontImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-blue-600 hover:text-blue-800 underline"
                            >
                              Front image
                            </a>
                          )}
                          {d.backImageUrl && (
                            <a
                              href={d.backImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-blue-600 hover:text-blue-800 underline"
                            >
                              Back image
                            </a>
                          )}
                        </div>

                        {(reviewedAt || reviewer || d.rejectionReason) && (
                          <div className="mt-2 text-[11px] text-gray-600 space-y-1">
                            {reviewedAt && (
                              <div>
                                Reviewed: {new Date(reviewedAt).toLocaleString()}
                              </div>
                            )}
                            {reviewer && <div>By: {reviewer}</div>}
                            {d.rejectionReason && (
                              <div className="text-rose-700">
                                Reason: {d.rejectionReason}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

/* helpers */
function Field({ label, value }) {
  return (
    <div>
      <div className="text-[11px] text-gray-500 mb-0.5">{label}</div>
      <div className="text-[13px] text-gray-800 border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50">
        {value || "—"}
      </div>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div>
      <label className="block text-[11px] text-gray-500 mb-0.5">{label}</label>
      <input
        {...props}
        className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
      />
    </div>
  );
}

function statusStyle(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("approved") || s.includes("verified")) {
    return "border-emerald-200 text-emerald-700 bg-emerald-50";
  }
  if (s.includes("reject") || s.includes("fail")) {
    return "border-rose-200 text-rose-700 bg-rose-50";
  }
  return "border-amber-200 text-amber-700 bg-amber-50";
}





