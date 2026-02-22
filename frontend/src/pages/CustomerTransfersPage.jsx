
import React, { useEffect, useMemo, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";

export default function CustomerTransfersPage() {
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState(null);

  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const fromOptions = accounts;
  const toOptions = useMemo(() => {
    // prevent selecting same account as from
    return accounts.filter((a) => String(a.id) !== String(fromAccountId));
  }, [accounts, fromAccountId]);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);

      const [accRes, txRes] = await Promise.all([
        axios.get("/customer/accounts"),
        axios.get("/customer/transfers"),
      ]);

      setAccounts(accRes.data?.accounts || accRes.data || []);
      setTransfers(txRes.data?.transfers || []);
    } catch (err) {
      console.error("Transfers page error:", err);
      setError(err.response?.data?.message || "Failed to load data");
      setAccounts([]);
      setTransfers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateTransfer = async (e) => {
    e.preventDefault();
    if (!fromAccountId || !toAccountId) return alert("Choose accounts");
    if (!amount || Number(amount) <= 0) return alert("Enter valid amount");

    try {
      setFormLoading(true);

      await axios.post("/customer/transfers/internal", {
        fromAccountId: Number(fromAccountId),
        toAccountId: Number(toAccountId),
        amount: Number(amount),
        description: description || null,
      });

      setAmount("");
      setDescription("");

      await loadAll();
    } catch (err) {
      console.error("Create transfer error:", err);
      alert(err.response?.data?.message || "Failed to create transfer");
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Transfers</h1>
          <p className="text-xs text-slate-400">
            Move money between your Okapi accounts and review transfer history.
          </p>
        </div>

        {/* Create transfer form */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-sm font-semibold text-slate-100 mb-3">
            Internal transfer
          </h2>

          {loading ? (
            <p className="text-xs text-slate-400">Loading accounts…</p>
          ) : accounts.length < 2 ? (
            <p className="text-xs text-slate-500">
              You need at least 2 accounts to do an internal transfer.
            </p>
          ) : (
            <form
              onSubmit={handleCreateTransfer}
              className="grid sm:grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="block mb-1 text-slate-300">From account</label>
                <select
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={fromAccountId}
                  onChange={(e) => {
                    setFromAccountId(e.target.value);
                    if (String(toAccountId) === String(e.target.value)) setToAccountId("");
                  }}
                >
                  <option value="">Select…</option>
                  {fromOptions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountType} • {a.accountNumber} • {a.currency}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-slate-300">To account</label>
                <select
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                >
                  <option value="">Select…</option>
                  {toOptions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountType} • {a.accountNumber} • {a.currency}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-slate-300">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-300">Description</label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={formLoading}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {formLoading ? "Processing…" : "Send transfer"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Transfers history */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-sm font-semibold text-slate-100 mb-3">
            Transfer history
          </h2>

          {loading ? (
            <p className="text-xs text-slate-400">Loading transfers…</p>
          ) : error ? (
            <p className="text-xs text-rose-400">{error}</p>
          ) : transfers.length === 0 ? (
            <p className="text-xs text-slate-500">No transfers yet.</p>
          ) : (
            <ul className="space-y-2 text-xs max-h-80 overflow-y-auto">
              {transfers.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
                >
                  <div>
                    <div className="font-medium text-slate-100">
                      {t.description || "Transfer"} • {t.transferType}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(t.createdAt).toLocaleString()} • {t.status || "pending"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-emerald-300">
                      -{t.amount?.toLocaleString?.() ?? t.amount ?? 0} {t.currency}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      From #{t.fromAccountId} → #{t.toAccountId}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}









// // src/pages/CustomerTransfersPage.jsx
// import React, { useEffect, useState } from "react";
// import CustomerLayout from "../components/CustomerLayout";
// import axios from "../lib/axios";

// export default function CustomerTransfersPage() {
//   const [transfers, setTransfers] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [formLoading, setFormLoading] = useState(false);
//   const [error, setError] = useState(null);

//   const [fromAccountId, setFromAccountId] = useState("");
//   const [toAccountId, setToAccountId] = useState("");
//   const [amount, setAmount] = useState("");
//   const [description, setDescription] = useState("");

//   const loadTransfers = async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const res = await axios.get("/customer/transfers"); // GET /api/customer/transfers
//       setTransfers(res.data?.transfers || []);
//     } catch (err) {
//       console.error("Transfers error:", err);
//       setError(err.response?.data?.message || "Failed to load transfers");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadTransfers();
//   }, []);

//   const handleCreateTransfer = async (e) => {
//     e.preventDefault();
//     if (!fromAccountId || !toAccountId || !amount) return;

//     try {
//       setFormLoading(true);
//       await axios.post("/customer/transfers/internal", {
//         fromAccountId: Number(fromAccountId),
//         toAccountId: Number(toAccountId),
//         amount: Number(amount),
//         description: description || null,
//       }); // POST /api/customer/transfers/internal

//       setFromAccountId("");
//       setToAccountId("");
//       setAmount("");
//       setDescription("");

//       await loadTransfers();
//     } catch (err) {
//       console.error("Create transfer error:", err);
//       alert(err.response?.data?.message || "Failed to create transfer");
//     } finally {
//       setFormLoading(false);
//     }
//   };

//   return (
//     <CustomerLayout>
//       <div className="space-y-6">
//         <div>
//           <h1 className="text-xl font-semibold text-slate-50">Transfers</h1>
//           <p className="text-xs text-slate-400">
//             Move money between your Okapi accounts and review transfer history.
//           </p>
//         </div>

//         {/* Create transfer form */}
//         <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
//           <h2 className="text-sm font-semibold text-slate-100 mb-3">
//             Internal transfer
//           </h2>
//           <form
//             onSubmit={handleCreateTransfer}
//             className="grid sm:grid-cols-2 gap-3 text-xs"
//           >
//             <div>
//               <label className="block mb-1 text-slate-300">
//                 From account ID
//               </label>
//               <input
//                 type="number"
//                 className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
//                 value={fromAccountId}
//                 onChange={(e) => setFromAccountId(e.target.value)}
//               />
//             </div>
//             <div>
//               <label className="block mb-1 text-slate-300">
//                 To account ID
//               </label>
//               <input
//                 type="number"
//                 className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
//                 value={toAccountId}
//                 onChange={(e) => setToAccountId(e.target.value)}
//               />
//             </div>
//             <div>
//               <label className="block mb-1 text-slate-300">Amount</label>
//               <input
//                 type="number"
//                 step="0.01"
//                 className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
//                 value={amount}
//                 onChange={(e) => setAmount(e.target.value)}
//               />
//             </div>
//             <div>
//               <label className="block mb-1 text-slate-300">Description</label>
//               <input
//                 type="text"
//                 className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
//                 value={description}
//                 onChange={(e) => setDescription(e.target.value)}
//                 placeholder="Optional"
//               />
//             </div>
//             <div className="sm:col-span-2">
//               <button
//                 type="submit"
//                 disabled={formLoading}
//                 className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
//               >
//                 {formLoading ? "Processing…" : "Send transfer"}
//               </button>
//             </div>
//           </form>
//         </div>

//         {/* Transfers history */}
//         <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
//           <h2 className="text-sm font-semibold text-slate-100 mb-3">
//             Transfer history
//           </h2>

//           {loading ? (
//             <p className="text-xs text-slate-400">Loading transfers…</p>
//           ) : error ? (
//             <p className="text-xs text-rose-400">{error}</p>
//           ) : transfers.length === 0 ? (
//             <p className="text-xs text-slate-500">No transfers yet.</p>
//           ) : (
//             <ul className="space-y-2 text-xs max-h-80 overflow-y-auto">
//               {transfers.map((t) => (
//                 <li
//                   key={t.id}
//                   className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
//                 >
//                   <div>
//                     <div className="font-medium text-slate-100">
//                       {t.description || "Transfer"} • {t.transferType}
//                     </div>
//                     <div className="text-[11px] text-slate-500">
//                       {new Date(t.createdAt).toLocaleString()} •{" "}
//                       {t.status || "pending"}
//                     </div>
//                   </div>
//                   <div className="text-right">
//                     <div className="font-semibold text-emerald-300">
//                       -{t.amount?.toLocaleString?.() ?? t.amount ?? 0}{" "}
//                       {t.currency}
//                     </div>
//                     <div className="text-[11px] text-slate-500">
//                       From #{t.fromAccountId} → #{t.toAccountId}
//                     </div>
//                   </div>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </div>
//       </div>
//     </CustomerLayout>
//   );
// }







