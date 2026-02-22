
// src/pages/CustomerAccountsPage.jsx
import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";

export default function CustomerAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [error, setError] = useState(null);

  const [selectedAccount, setSelectedAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx] = useState(false);

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        setLoadingAccounts(true);
        setError(null);
        const res = await axios.get("/customer/accounts"); // GET /api/customer/accounts
        setAccounts(res.data?.accounts || []);
      } catch (err) {
        console.error("Accounts error:", err);
        setError(err.response?.data?.message || "Failed to load accounts");
      } finally {
        setLoadingAccounts(false);
      }
    };
    loadAccounts();
  }, []);

  const loadTransactions = async (account) => {
    setSelectedAccount(account);
    setTransactions([]);
    if (!account) return;

    try {
      setLoadingTx(true);
      const res = await axios.get(
        `/customer/accounts/${account.id}/transactions`
      ); // GET /api/customer/accounts/:id/transactions
      setTransactions(res.data?.transactions || []);
    } catch (err) {
      console.error("Transactions error:", err);
      setTransactions([]);
    } finally {
      setLoadingTx(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Accounts</h1>
          <p className="text-xs text-slate-400">
            View all your Okapi accounts and their latest transactions.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1.1fr,0.9fr] gap-5">
          {/* Accounts list */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">
              Your accounts
            </h2>

            {loadingAccounts ? (
              <p className="text-xs text-slate-400">Loading accounts…</p>
            ) : error ? (
              <p className="text-xs text-rose-400">{error}</p>
            ) : accounts.length === 0 ? (
              <p className="text-xs text-slate-500">
                You don&apos;t have any accounts yet.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {accounts.map((acc) => {
                  const isActive = selectedAccount?.id === acc.id;
                  return (
                    <li
                      key={acc.id}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition ${
                        isActive
                          ? "bg-slate-950 border border-emerald-500/70"
                          : "bg-slate-950/70 hover:bg-slate-950 border border-slate-800"
                      }`}
                      onClick={() => loadTransactions(acc)}
                    >
                      <div>
                        <div className="font-medium text-slate-50">
                          {acc.accountType} • {acc.currency}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {acc.accountNumber}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-slate-50">
                          {acc.currentBalance?.toLocaleString?.() ??
                            acc.currentBalance ??
                            0}{" "}
                          {acc.currency}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {acc.accountStatus}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Transactions for selected account */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">
              Transactions
            </h2>

            {!selectedAccount ? (
              <p className="text-xs text-slate-500">
                Select an account on the left to see its transactions.
              </p>
            ) : loadingTx ? (
              <p className="text-xs text-slate-400">
                Loading transactions for {selectedAccount.accountNumber}…
              </p>
            ) : transactions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No transactions yet for this account.
              </p>
            ) : (
              <ul className="space-y-2 text-xs max-h-72 overflow-y-auto pr-1">
                {transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-slate-100">
                        {tx.description || tx.reference || "Transaction"}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-semibold ${
                          tx.transactionType === "credit"
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }`}
                      >
                        {tx.transactionType === "credit" ? "+" : "-"}
                        {tx.amount?.toLocaleString?.() ?? tx.amount ?? 0}{" "}
                        {tx.currency}
                      </div>
                    </div>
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
// import { CreditCard } from "lucide-react";

// export default function CustomerAccountsPage() {
//   const [accounts, setAccounts] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const load = async () => {
//       try {
//         const res = await axios.get("/customer/accounts");
//         setAccounts(res.data?.accounts || []);
//       } catch (err) {
//         console.error("CustomerAccounts error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };
//     load();
//   }, []);

//   return (
//     <CustomerLayout>
//       <div className="space-y-4">
//         <h1 className="text-xl font-semibold text-slate-50">Your accounts</h1>
//         <p className="text-xs text-slate-400">
//           Checking, savings and loan repayment accounts linked to your profile.
//         </p>

//         <div className="mt-4 grid md:grid-cols-2 gap-4">
//           {loading ? (
//             <div className="text-xs text-slate-400">Loading accounts…</div>
//           ) : accounts.length === 0 ? (
//             <div className="text-xs text-slate-400">
//               No accounts yet. Once your application is approved,
//               accounts will appear here.
//             </div>
//           ) : (
//             accounts.map((acc) => (
//               <div
//                 key={acc.id}
//                 className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2"
//               >
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-2">
//                     <span className="h-8 w-8 rounded-xl bg-slate-950 flex items-center justify-center">
//                       <CreditCard size={18} className="text-emerald-300" />
//                     </span>
//                     <div>
//                       <div className="text-sm font-semibold text-slate-50">
//                         {acc.accountType} • {acc.currency}
//                       </div>
//                       <div className="text-[11px] text-slate-400">
//                         {acc.accountNumber}
//                       </div>
//                     </div>
//                   </div>
//                   <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-950 text-slate-200 border border-slate-700">
//                     {acc.accountStatus}
//                   </span>
//                 </div>

//                 <div className="flex justify-between text-xs text-slate-300">
//                   <span>Balance</span>
//                   <span className="font-semibold">
//                     {acc.currentBalance?.toLocaleString()} {acc.currency}
//                   </span>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>
//       </div>
//     </CustomerLayout>
//   );
// }
