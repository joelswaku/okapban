// src/pages/CustomerBeneficiariesPage.jsx
import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";

export default function CustomerBeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState(null);

  const [name, setName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountType, setAccountType] = useState("internal");

  const loadBeneficiaries = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get("/customer/beneficiaries"); // GET /api/customer/beneficiaries
      setBeneficiaries(res.data?.beneficiaries || []);
    } catch (err) {
      console.error("Beneficiaries error:", err);
      setError(err.response?.data?.message || "Failed to load beneficiaries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBeneficiaries();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name || !accountNumber) return;

    try {
      setFormLoading(true);
      await axios.post("/customer/beneficiaries", {
        name,
        bankName: bankName || null,
        accountNumber,
        accountType,
      }); // POST /api/customer/beneficiaries

      setName("");
      setBankName("");
      setAccountNumber("");
      setAccountType("internal");
      await loadBeneficiaries();
    } catch (err) {
      console.error("Create beneficiary error:", err);
      alert(err.response?.data?.message || "Failed to create beneficiary");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this beneficiary?")) return;
    try {
      await axios.delete(`/customer/beneficiaries/${id}`); // DELETE /api/customer/beneficiaries/:id
      await loadBeneficiaries();
    } catch (err) {
      console.error("Delete beneficiary error:", err);
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">
            Beneficiaries
          </h1>
          <p className="text-xs text-slate-400">
            Manage people and accounts you send money to.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1.1fr,0.9fr] gap-5">
          {/* Form */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">
              Add beneficiary
            </h2>
            <form
              onSubmit={handleCreate}
              className="grid sm:grid-cols-2 gap-3 text-xs"
            >
              <div className="sm:col-span-2">
                <label className="block mb-1 text-slate-300">Name</label>
                <input
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="block mb-1 text-slate-300">Bank name</label>
                <input
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Okapi, Other bank…"
                />
              </div>
              <div>
                <label className="block mb-1 text-slate-300">
                  Account number
                </label>
                <input
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="block mb-1 text-slate-300">
                  Account type
                </label>
                <select
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                >
                  <option value="internal">Internal (Okapi)</option>
                  <option value="external">External bank</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={formLoading}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {formLoading ? "Saving…" : "Save beneficiary"}
                </button>
              </div>
            </form>
          </div>

          {/* List */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">
              Saved beneficiaries
            </h2>

            {loading ? (
              <p className="text-xs text-slate-400">Loading…</p>
            ) : error ? (
              <p className="text-xs text-rose-400">{error}</p>
            ) : beneficiaries.length === 0 ? (
              <p className="text-xs text-slate-500">No beneficiaries yet.</p>
            ) : (
              <ul className="space-y-2 text-xs max-h-80 overflow-y-auto">
                {beneficiaries.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-slate-100">
                        {b.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {b.bankName || "Internal"} • {b.accountNumber}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(b.id)}
                      className="text-[11px] text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}





























// import React, { useEffect, useState } from "react";
// import CustomerLayout from "../components/CustomerLayout";
// import axios from "../lib/axios";
// import { toast } from "react-hot-toast";
// import { Users, Trash2 } from "lucide-react";

// export default function CustomerBeneficiariesPage() {
//   const [beneficiaries, setBeneficiaries] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [creating, setCreating] = useState(false);

//   const [form, setForm] = useState({
//     name: "",
//     bankName: "",
//     accountNumber: "",
//     accountType: "internal",
//   });

//   const updateField = (field, value) =>
//     setForm((prev) => ({ ...prev, [field]: value }));

//   const load = async () => {
//     try {
//       setLoading(true);
//       const res = await axios.get("/customer/beneficiaries");
//       setBeneficiaries(res.data?.beneficiaries || []);
//     } catch (err) {
//       console.error("Load beneficiaries error:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     load();
//   }, []);

//   const handleCreate = async (e) => {
//     e.preventDefault();
//     if (!form.name || !form.accountNumber) {
//       toast.error("Name and account number are required");
//       return;
//     }

//     setCreating(true);
//     try {
//       await axios.post("/customer/beneficiaries", form);
//       toast.success("Beneficiary saved");
//       setForm({
//         name: "",
//         bankName: "",
//         accountNumber: "",
//         accountType: "internal",
//       });
//       await load();
//     } catch (err) {
//       console.error("Create beneficiary error:", err);
//       const msg =
//         err.response?.data?.message || "Failed to create beneficiary";
//       toast.error(msg);
//     } finally {
//       setCreating(false);
//     }
//   };

//   const handleDelete = async (id) => {
//     if (!window.confirm("Remove this beneficiary?")) return;
//     try {
//       await axios.delete(`/customer/beneficiaries/${id}`);
//       toast.success("Beneficiary removed");
//       setBeneficiaries((prev) => prev.filter((b) => b.id !== id));
//     } catch (err) {
//       console.error("Delete beneficiary error:", err);
//       const msg =
//         err.response?.data?.message || "Failed to delete beneficiary";
//       toast.error(msg);
//     }
//   };

//   return (
//     <CustomerLayout>
//       <div className="space-y-4">
//         <div className="flex items-center gap-2">
//           <Users size={20} className="text-emerald-400" />
//           <div>
//             <h1 className="text-xl font-semibold text-slate-50">
//               Beneficiaries
//             </h1>
//             <p className="text-xs text-slate-400">
//               Save trusted recipients for faster transfers.
//             </p>
//           </div>
//         </div>

//         {/* Form */}
//         <form
//           onSubmit={handleCreate}
//           className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs"
//         >
//           <div className="grid sm:grid-cols-2 gap-3">
//             <div>
//               <label className="block text-slate-300 mb-1">Name</label>
//               <input
//                 type="text"
//                 value={form.name}
//                 onChange={(e) => updateField("name", e.target.value)}
//                 className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
//               />
//             </div>
//             <div>
//               <label className="block text-slate-300 mb-1">Bank</label>
//               <input
//                 type="text"
//                 value={form.bankName}
//                 onChange={(e) => updateField("bankName", e.target.value)}
//                 placeholder="Okapi Bank or Other Bank"
//                 className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
//               />
//             </div>
//           </div>

//           <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
//             <div>
//               <label className="block text-slate-300 mb-1">
//                 Account number / IBAN
//               </label>
//               <input
//                 type="text"
//                 value={form.accountNumber}
//                 onChange={(e) =>
//                   updateField("accountNumber", e.target.value)
//                 }
//                 className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
//               />
//             </div>
//             <div>
//               <label className="block text-slate-300 mb-1">
//                 Account type
//               </label>
//               <select
//                 value={form.accountType}
//                 onChange={(e) =>
//                   updateField("accountType", e.target.value)
//                 }
//                 className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
//               >
//                 <option value="internal">Okapi account</option>
//                 <option value="external">Other bank</option>
//               </select>
//             </div>
//           </div>

//           <div className="flex justify-end">
//             <button
//               type="submit"
//               disabled={creating}
//               className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 disabled:opacity-60"
//             >
//               {creating ? "Saving…" : "Save beneficiary"}
//             </button>
//           </div>
//         </form>

//         {/* List */}
//         <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
//           <div className="flex items-center justify-between mb-2">
//             <h2 className="text-sm font-semibold text-slate-100">
//               Saved beneficiaries
//             </h2>
//             <span className="text-[11px] text-slate-400">
//               {beneficiaries.length} total
//             </span>
//           </div>

//           {loading ? (
//             <div className="text-xs text-slate-400">Loading…</div>
//           ) : beneficiaries.length === 0 ? (
//             <div className="text-xs text-slate-400">
//               You don’t have any beneficiaries yet.
//             </div>
//           ) : (
//             <ul className="divide-y divide-slate-800 text-xs">
//               {beneficiaries.map((b) => (
//                 <li
//                   key={b.id}
//                   className="py-2 flex items-center justify-between gap-2"
//                 >
//                   <div>
//                     <div className="font-medium text-slate-100">
//                       {b.name}
//                     </div>
//                     <div className="text-[11px] text-slate-400">
//                       {b.bankName || "Okapi"} • {b.accountNumber}
//                     </div>
//                   </div>
//                   <button
//                     type="button"
//                     onClick={() => handleDelete(b.id)}
//                     className="h-7 w-7 rounded-full bg-slate-950 flex items-center justify-center text-slate-300 hover:text-rose-400"
//                   >
//                     <Trash2 size={14} />
//                   </button>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </div>
//       </div>
//     </CustomerLayout>
//   );
// }
