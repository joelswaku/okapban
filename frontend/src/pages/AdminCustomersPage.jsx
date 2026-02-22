// src/pages/AdminCustomersPage.jsx
import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { useAdminCustomersStore } from "../store/adminCustomersStore";
import { useAdminStore } from "../store/adminStore";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";

/* -----------------------------------------
 * New customer + optional KYC document form
 * ----------------------------------------- */

function NewCustomerForm() {
  const { createCustomer, loadingCreate } = useAdminCustomersStore();
  const { fetchKycCenter } = useAdminStore();

  const [open, setOpen] = useState(false);

  // basic customer fields
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    addressLine1: "",
    city: "",
    country: "",
  });

  // KYC doc fields
  const [kyc, setKyc] = useState({
    documentType: "carte_electeur",
    documentNumber: "",
    issueDate: "",
    expiryDate: "",
  });

  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const isSaving = loadingCreate || uploadingDoc;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleKycChange = (e) => {
    const { name, value } = e.target;
    setKyc((prev) => ({ ...prev, [name]: value }));
  };

  // helper: upload one image through /upload/image
  const uploadImage = async (file) => {
    const fd = new FormData();
    fd.append("file", file);

    const res = await axios.post("/upload/image", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return res.data?.url || res.data?.secure_url;
  };

  const resetAll = () => {
    setForm({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      addressLine1: "",
      city: "",
      country: "",
    });
    setKyc({
      documentType: "carte_electeur",
      documentNumber: "",
      issueDate: "",
      expiryDate: "",
    });
    setFrontFile(null);
    setBackFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.firstName || !form.lastName || !form.email) {
      toast.error("First name, last name and email are required");
      return;
    }

    // 1) create customer
    const newCustomer = await createCustomer(form);
    if (!newCustomer) {
      // error is already handled in the store
      return;
    }

    // 2) decide if we have a doc to upload
    const shouldUploadDoc = frontFile && kyc.documentType;

    if (!shouldUploadDoc) {
      toast.success("Customer created (no KYC document uploaded)");
      resetAll();
      setOpen(false);
      // still refresh KYC center so new customer appears in "Pending KYC customers"
      try {
        await fetchKycCenter();
      } catch (err) {
        console.warn(
          "fetchKycCenter after create (no doc) failed:",
          err?.message
        );
      }
      return;
    }

    // 3) upload document images + create IdentityDocument row
    try {
      setUploadingDoc(true);

      const frontImageUrl = await uploadImage(frontFile);
      const backImageUrl = backFile ? await uploadImage(backFile) : null;

      await axios.post("/admin/kyc/documents", {
        customerId: newCustomer.id,
        documentType: kyc.documentType,
        documentNumber: kyc.documentNumber || null,
        issueDate: kyc.issueDate || null,
        expiryDate: kyc.expiryDate || null,
        frontImageUrl,
        backImageUrl,
      });

      toast.success("Customer created and KYC document saved");

      // refresh KYC center lists
      try {
        await fetchKycCenter();
      } catch (err) {
        console.warn("fetchKycCenter after create failed:", err?.message);
      }

      resetAll();
      setOpen(false);
    } catch (err) {
      console.error("Admin KYC upload error:", err);
      toast.error(
        err.response?.data?.message ||
          "Customer created, but KYC document upload failed"
      );
    } finally {
      setUploadingDoc(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100">
        <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          Register new customer
        </div>
        <button
          onClick={() => setOpen((v) => !v)}
          className="text-xs text-blue-600 hover:text-blue-800"
        >
          {open ? "Close" : "Open form"}
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="px-4 py-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
        >
          {/* BASIC FIELDS */}
          <div>
            <label className="block text-gray-500 mb-1">First name *</label>
            <input
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Last name *</label>
            <input
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Email *</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Phone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Date of birth</label>
            <input
              type="date"
              name="dateOfBirth"
              value={form.dateOfBirth}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Address</label>
            <input
              name="addressLine1"
              value={form.addressLine1}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">City</label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-500 mb-1">Country</label>
            <input
              name="country"
              value={form.country}
              onChange={handleChange}
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
            />
          </div>

          {/* KYC DOCUMENT SECTION */}
          <div className="md:col-span-2 mt-4 border-t pt-4">
            <h3 className="text-sm font-semibold text-slate-800 mb-2">
              KYC document (optional)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Document type
                </label>
                <select
                  name="documentType"
                  value={kyc.documentType}
                  onChange={handleKycChange}
                  className="w-full border rounded-md px-2 py-1 text-sm"
                >
                  <option value="carte_electeur">Carte d’électeur</option>
                  <option value="passeport">Passeport</option>
                  <option value="permis_conduire">Permis de conduire</option>
                  <option value="carte_identite">Carte d’identité</option>
                  <option value="autre">Autre</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Document number
                </label>
                <input
                  type="text"
                  name="documentNumber"
                  value={kyc.documentNumber}
                  onChange={handleKycChange}
                  className="w-full border rounded-md px-2 py-1 text-sm"
                  placeholder="AB1234567"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Issue date
                </label>
                <input
                  type="date"
                  name="issueDate"
                  value={kyc.issueDate}
                  onChange={handleKycChange}
                  className="w-full border rounded-md px-2 py-1 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Expiry date
                </label>
                <input
                  type="date"
                  name="expiryDate"
                  value={kyc.expiryDate}
                  onChange={handleKycChange}
                  className="w-full border rounded-md px-2 py-1 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Front image (required if you upload)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFrontFile(e.target.files[0] || null)}
                  className="w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Back image (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBackFile(e.target.files[0] || null)}
                  className="w-full text-xs"
                />
              </div>
            </div>
          </div>

          {/* BUTTONS */}
          <div className="md:col-span-2 flex justify-end gap-2 mt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 text-gray-600"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Create customer"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/* -----------------------------------------
 * Page: list + search customers
 * ----------------------------------------- */
export default function AdminCustomersPage() {
  const {
    customers,
    total,
    query,
    loadingList,
    error,
    fetchCustomers,
    setQuery,
    resetError,
  } = useAdminCustomersStore();

  const navigate = useNavigate(); // 👈 needed for row click

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setQuery({ search: value, page: 1 });
    fetchCustomers({ search: value, page: 1 });
  };

  const handlePageChange = (direction) => {
    const nextPage = query.page + direction;
    if (nextPage < 1) return;
    setQuery({ page: nextPage });
    fetchCustomers({ page: nextPage });
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Customers</h1>
            <p className="text-xs text-gray-500">
              Manage customer profiles and register new customers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search by name, email, customer #"
              value={query.search}
              onChange={handleSearchChange}
              className="text-xs border rounded-lg px-3 py-1.5 w-64"
            />
          </div>
        </div>

        {error && (
          <div
            className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 cursor-pointer"
            onClick={resetError}
          >
            {error}
          </div>
        )}

        {/* register form */}
        <NewCustomerForm />

        {/* list */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-100 flex justify-between text-[11px] text-gray-500">
            <span>Customers</span>
            <span>
              {total} total • page {query.page}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px]">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Customer</th>
                  <th className="px-4 py-2 text-left font-medium">
                    Customer #
                  </th>
                  <th className="px-4 py-2 text-left font-medium">Email</th>
                  <th className="px-4 py-2 text-left font-medium">Phone</th>
                  <th className="px-4 py-2 text-left font-medium">
                    KYC status
                  </th>
                  <th className="px-4 py-2 text-left font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 && !loadingList && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-gray-400"
                    >
                      No customers found.
                    </td>
                  </tr>
                )}
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/admin/customers/${c.id}`)}
                    className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-4 py-2 text-gray-800">
                      {c.fullName ||
                        `${c.firstName || ""} ${c.lastName || ""}`.trim()}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {c.customerNumber || "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">{c.email}</td>
                    <td className="px-4 py-2 text-gray-500">{c.phone}</td>
                    <td className="px-4 py-2 text-gray-500">
                      {c.kycStatus || c.status || "pending"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {c.createdAt
                        ? new Date(c.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* pagination */}
          <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
            <div>{loadingList ? "Loading customers…" : ""}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(-1)}
                disabled={query.page === 1 || loadingList}
                className="px-2 py-1 border rounded-lg disabled:opacity-40"
              >
                Prev
              </button>
              <button
                onClick={() => handlePageChange(1)}
                disabled={loadingList}
                className="px-2 py-1 border rounded-lg"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
