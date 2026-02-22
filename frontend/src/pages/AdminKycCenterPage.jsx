// src/pages/AdminKycCenterPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { useAdminStore } from "../store/adminStore";

export default function AdminKycCenterPage() {
  const navigate = useNavigate();

  const {
    kycCustomers,
    kycDocuments,
    loadingKyc,
    error,
    resetAdminError,
    fetchKycCenter,
    updateKycDocumentStatus,
    updateCustomerKycStatus,

    // filters in store
    kycFilters,
    setKycFilters,
  } = useAdminStore();

  // ✅ Search onChange (debounced)
  const [q, setQ] = useState(kycFilters?.search || "");
  const debounceRef = useRef(null);

  useEffect(() => {
    // initial load with defaults
    fetchKycCenter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep input in sync if store changes somewhere else
  useEffect(() => {
    setQ(kycFilters?.search || "");
  }, [kycFilters?.search]);

  const applyFiltersNow = () => {
    fetchKycCenter(); // uses current store filters
  };

  const onChangeSearch = (val) => {
    setQ(val);

    // update store (merge)
    setKycFilters((prev) => ({
      ...(prev || {}),
      search: val,
      page: 1,
    }));

    // debounce fetch
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchKycCenter();
    }, 350);
  };

  const onChangeCustomerStatus = (val) => {
    setKycFilters((prev) => ({
      ...(prev || {}),
      customerStatus: val,
      page: 1,
    }));
    fetchKycCenter();
  };

  const onChangeDocumentStatus = (val) => {
    setKycFilters((prev) => ({
      ...(prev || {}),
      documentStatus: val,
      page: 1,
    }));
    fetchKycCenter();
  };

  // Optional: local fallback filter (if backend doesn't filter yet)
  const filteredCustomers = useMemo(() => {
    const search = String(kycFilters?.search || "").trim().toLowerCase();
    if (!search) return kycCustomers || [];
    return (kycCustomers || []).filter((c) => {
      const name = `${c.firstName || ""} ${c.lastName || ""}`.toLowerCase();
      const email = String(c.email || "").toLowerCase();
      const num = String(c.customerNumber || "").toLowerCase();
      return (
        name.includes(search) ||
        email.includes(search) ||
        num.includes(search) ||
        String(c.customerId || "").includes(search)
      );
    });
  }, [kycCustomers, kycFilters?.search]);

  const filteredDocuments = useMemo(() => {
    const search = String(kycFilters?.search || "").trim().toLowerCase();
    if (!search) return kycDocuments || [];
    return (kycDocuments || []).filter((d) => {
      const name = `${d.firstName || ""} ${d.lastName || ""}`.toLowerCase();
      const email = String(d.email || "").toLowerCase();
      const num = String(d.customerNumber || "").toLowerCase();
      const doc = String(d.documentType || "").toLowerCase();
      return (
        name.includes(search) ||
        email.includes(search) ||
        num.includes(search) ||
        doc.includes(search) ||
        String(d.customerId || "").includes(search)
      );
    });
  }, [kycDocuments, kycFilters?.search]);

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">KYC Center</h1>
            <p className="text-xs text-gray-500">
              Review identity documents and approve or reject customer KYC.
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 cursor-pointer"
            onClick={resetAdminError}
          >
            {error}
          </div>
        )}

        {/* Filters bar (bank-style) */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-3">
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            <div className="flex-1">
              <label className="block text-[11px] text-gray-500 mb-1">
                Search
              </label>
              <input
                type="text"
                placeholder="Search name / email / customer #"
                value={q}
                onChange={(e) => onChangeSearch(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
              <p className="mt-1 text-[11px] text-gray-400">
                Auto-search as you type.
              </p>
            </div>

            <div className="w-full lg:w-56">
              <label className="block text-[11px] text-gray-500 mb-1">
                Customer status
              </label>
              <select
                value={kycFilters?.customerStatus || "pending"}
                onChange={(e) => onChangeCustomerStatus(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                <option value="pending">Pending</option>
                <option value="partial_verified">Partially verified</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
            </div>

            <div className="w-full lg:w-56">
              <label className="block text-[11px] text-gray-500 mb-1">
                Document status
              </label>
              <select
                value={kycFilters?.documentStatus || "pending"}
                onChange={(e) => onChangeDocumentStatus(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
            </div>

            {/* Optional manual button (still useful) */}
            <div className="flex gap-2">
              <button
                onClick={applyFiltersNow}
                disabled={loadingKyc}
                className="px-4 py-2 rounded-xl text-sm bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loadingKyc ? "Loading…" : "Refresh"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setKycFilters((prev) => ({
                    ...(prev || {}),
                    search: "",
                    customerStatus: "pending",
                    documentStatus: "pending",
                    page: 1,
                  }));
                  fetchKycCenter();
                }}
                className="px-4 py-2 rounded-xl text-sm border border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Panels */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1.8fr] gap-4">
          {/* Left: KYC customers */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  Customers with pending KYC
                </div>
                <div className="text-[11px] text-gray-500">
                  {filteredCustomers.length} customer(s)
                  {loadingKyc ? " • loading…" : ""}
                </div>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {filteredCustomers.length === 0 && !loadingKyc && (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No customers waiting for KYC.
                </div>
              )}

              {filteredCustomers.map((c) => (
                <div
                  key={c.customerId}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/admin/customers/${c.customerId}`)
                    }
                    className="text-left flex-1"
                  >
                    <div className="font-semibold text-gray-900 text-sm">
                      {c.firstName} {c.lastName}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      #{c.customerNumber} • {c.email}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      KYC: {c.kycStatus}
                    </div>
                  </button>

                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() =>
                        updateCustomerKycStatus(c.customerId, "verified")
                      }
                      className="px-3 py-1.5 rounded-xl text-[11px] bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Mark verified
                    </button>
                    {c.kycStatus !== "rejected" && (
                      <button
                        onClick={() =>
                          updateCustomerKycStatus(c.customerId, "rejected")
                        }
                        className="px-3 py-1.5 rounded-xl text-[11px] border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        Mark rejected
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Pending documents */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  Identity documents
                </div>
                <div className="text-[11px] text-gray-500">
                  {filteredDocuments.length} document(s)
                  {loadingKyc ? " • loading…" : ""}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-[11px]">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      Document
                    </th>
                    <th className="px-4 py-3 text-left font-medium">Images</th>
                    <th className="px-4 py-3 text-left font-medium">
                      Submitted
                    </th>
                    <th className="px-4 py-3 text-left font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="text-[12px]">
                  {filteredDocuments.length === 0 && !loadingKyc && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-gray-400"
                      >
                        No documents found.
                      </td>
                    </tr>
                  )}

                  {filteredDocuments.map((d) => (
                    <tr
                      key={d.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/admin/customers/${d.customerId}`)
                          }
                          className="text-left"
                        >
                          <div className="font-semibold text-gray-900">
                            {d.firstName} {d.lastName}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            #{d.customerNumber}
                          </div>
                          <div className="text-[11px] text-gray-400">
                            {d.email}
                          </div>
                        </button>
                      </td>

                      <td className="px-4 py-3 text-gray-700">
                        <div className="font-medium">{d.documentType}</div>
                        <div className="text-[11px] text-gray-500">
                          {d.documentNumber || "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-700">
                        <div className="flex flex-col gap-1">
                          {d.frontImageUrl && (
                            <a
                              href={d.frontImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline text-[12px]"
                            >
                              Front
                            </a>
                          )}
                          {d.backImageUrl && (
                            <a
                              href={d.backImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline text-[12px]"
                            >
                              Back
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-500 text-[11px]">
                        {d.createdAt
                          ? new Date(d.createdAt).toLocaleString()
                          : "—"}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() =>
                              updateKycDocumentStatus(d.id, "verified")
                            }
                            className="px-3 py-1.5 rounded-xl text-[11px] bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() =>
                              updateKycDocumentStatus(
                                d.id,
                                "rejected",
                                "Document not readable"
                              )
                            }
                            className="px-3 py-1.5 rounded-xl text-[11px] border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-gray-100 text-[11px] text-gray-500">
              Tip: click a customer to open details.
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

























// // src/pages/AdminKycCenterPage.jsx
// import React, { useEffect } from "react";
// import AdminLayout from "../components/AdminLayout";
// import { useAdminStore } from "../store/adminStore";

// export default function AdminKycCenterPage() {

//   const {
//     kycCustomers,
//     kycDocuments,
//     loadingKyc,
//     error,
//     resetAdminError,
//     fetchKycCenter,
//     updateKycDocumentStatus,
//     updateCustomerKycStatus,
//     //new added
//     kycFilters,
//   setKycFilters,

//   } = useAdminStore();

// //   useEffect(() => {
// //     fetchKycCenter();
// //   }, [fetchKycCenter]);
//   //add new
  
// useEffect(() => {
//   fetchKycCenter(); // initial load with defaults
// }, []);

// const handleApply = () => {
//   fetchKycCenter(); // uses current kycFilters from store
// };

//   return (
//     <AdminLayout>
//       <div className="space-y-4">
//         <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
//           <div>
//             <h1 className="text-xl font-semibold text-gray-900">
//               KYC Center
//             </h1>
//             <p className="text-xs text-gray-500">
//               Review identity documents and approve or reject customer KYC.
//             </p>
//           </div>
//         </div>

//         {error && (
//           <div
//             className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 cursor-pointer"
//             onClick={resetAdminError}
//           >
//             {error}
//           </div>
//         )}

//         <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1.8fr] gap-4">
//           {/* Left: KYC customers */}
//           <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
//             <div className="px-4 py-2 border-b border-gray-100 text-[11px] text-gray-500 flex justify-between">
//               <span>Customers with pending KYC</span>
//               <span>
//                 {kycCustomers.length} customer(s)
//                 {loadingKyc ? " • loading…" : ""}
//               </span>
//             </div>

//             <div className="divide-y divide-gray-100 text-[11px]">
//               {kycCustomers.length === 0 && !loadingKyc && (
//                 <div className="px-4 py-4 text-center text-gray-400">
//                   No customers waiting for KYC.
//                 </div>
//               )}

//               {kycCustomers.map((c) => (
//                 <div
//                   key={c.customerId}
//                   className="px-4 py-3 flex items-center justify-between gap-3"
//                 >
//                   <div>
//                     <div className="font-semibold text-gray-900">
//                       {c.firstName} {c.lastName}
//                     </div>
//                     <div className="text-[11px] text-gray-500">
//                       #{c.customerNumber} • {c.email}
//                     </div>
//                     <div className="text-[11px] text-gray-400">
//                       KYC status: {c.kycStatus}
//                     </div>
//                   </div>
//                   <div className="flex flex-col items-end gap-1">
//                     <button
//                       onClick={() =>
//                         updateCustomerKycStatus(c.customerId, "verified")
//                       }
//                       className="px-2 py-1 rounded-lg text-[11px] bg-emerald-600 text-white hover:bg-emerald-700"
//                     >
//                       Mark verified
//                     </button>
//                     {c.kycStatus !== "rejected" && (
//                       <button
//                         onClick={() =>
//                           updateCustomerKycStatus(c.customerId, "rejected")
//                         }
//                         className="px-2 py-1 rounded-lg text-[11px] border border-red-200 text-red-600 hover:bg-red-50"
//                       >
//                         Mark rejected
//                       </button>
//                     )}
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>

//           {/* Right: Pending documents */}
//           <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
//             <div className="px-4 py-2 border-b border-gray-100 text-[11px] text-gray-500 flex justify-between">
//               <span>Pending identity documents</span>
//               <span>
//                 {kycDocuments.length} document(s)
//                 {loadingKyc ? " • loading…" : ""}
//               </span>
//             </div>

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-[11px]">
//                 <thead className="bg-gray-50 text-gray-500">
//                   <tr>
//                     <th className="px-4 py-2 text-left font-medium">Customer</th>
//                     <th className="px-4 py-2 text-left font-medium">
//                       Document
//                     </th>
//                     <th className="px-4 py-2 text-left font-medium">Images</th>
//                     <th className="px-4 py-2 text-left font-medium">
//                       Submitted
//                     </th>
//                     <th className="px-4 py-2 text-left font-medium">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {kycDocuments.length === 0 && !loadingKyc && (
//                     <tr>
//                       <td
//                         colSpan={5}
//                         className="px-4 py-6 text-center text-gray-400"
//                       >
//                         No pending documents.
//                       </td>
//                     </tr>
//                   )}

//                   {kycDocuments.map((d) => (
//                     <tr
//                       key={d.id}
//                       className="border-t border-gray-100 hover:bg-gray-50"
//                     >
//                       <td className="px-4 py-2">
//                         <div className="font-medium text-gray-800">
//                           {d.firstName} {d.lastName}
//                         </div>
//                         <div className="text-[11px] text-gray-500">
//                           #{d.customerNumber}
//                         </div>
//                         <div className="text-[11px] text-gray-400">
//                           {d.email}
//                         </div>
//                       </td>
//                       <td className="px-4 py-2 text-gray-700">
//                         <div>{d.documentType}</div>
//                         <div className="text-[11px] text-gray-500">
//                           {d.documentNumber || "—"}
//                         </div>
//                       </td>
//                       <td className="px-4 py-2 text-gray-700">
//                         <div className="flex flex-col gap-1">
//                           {d.frontImageUrl && (
//                             <a
//                               href={d.frontImageUrl}
//                               target="_blank"
//                               rel="noreferrer"
//                               className="text-blue-600 hover:underline"
//                             >
//                               Front
//                             </a>
//                           )}
//                           {d.backImageUrl && (
//                             <a
//                               href={d.backImageUrl}
//                               target="_blank"
//                               rel="noreferrer"
//                               className="text-blue-600 hover:underline"
//                             >
//                               Back
//                             </a>
//                           )}
//                         </div>
//                       </td>
//                       <td className="px-4 py-2 text-gray-500">
//                         {d.createdAt
//                           ? new Date(d.createdAt).toLocaleString()
//                           : "—"}
//                       </td>
//                       <td className="px-4 py-2">
//                         <div className="flex flex-col gap-1">
//                           <button
//                             onClick={() =>
//                               updateKycDocumentStatus(d.id, "verified")
//                             }
//                             className="px-2 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
//                           >
//                             Verify
//                           </button>
//                           <button
//                             onClick={() =>
//                               updateKycDocumentStatus(
//                                 d.id,
//                                 "rejected",
//                                 "Document not readable"
//                               )
//                             }
//                             className="px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
//                           >
//                             Reject
//                           </button>
//                         </div>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//             <select
//   value={kycFilters.customerStatus}
//   onChange={(e) => setKycFilters({ customerStatus: e.target.value })}
// >
//   <option value="pending">Pending</option>
//   <option value="partial_verified">Partially verified</option>
//   <option value="verified">Verified</option>
//   <option value="rejected">Rejected</option>
//   <option value="all">All</option>
// </select>

// <input
//   type="text"
//   placeholder="Search name / email / customer #"
//   value={kycFilters.search}
//   onChange={(e) => setKycFilters({ search: e.target.value })}
// />

// <button onClick={handleApply}>Apply filters</button>

//           </div>
//         </div>
//       </div>
//     </AdminLayout>
//   );
// }
