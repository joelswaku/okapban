import React, { useEffect, useMemo, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";

export default function CustomerCashPage() {
  const [accounts, setAccounts] = useState([]);
  const [loadingAcc, setLoadingAcc] = useState(true);

  const [mode, setMode] = useState("deposit"); // deposit | withdraw
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedAccount = useMemo(
    () => accounts.find((a) => String(a.id) === String(accountId)),
    [accounts, accountId]
  );

  const loadAccounts = async () => {
    try {
      setLoadingAcc(true);
      const res = await axios.get("/customer/accounts");
      setAccounts(res.data?.accounts || res.data || []);
    } catch (err) {
      console.error("cash page accounts error:", err);
      setAccounts([]);
    } finally {
      setLoadingAcc(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const submit = async (e) => {
    e.preventDefault();

    if (!accountId) return alert("Choose an account");
    if (!amount || Number(amount) <= 0) return alert("Enter a valid amount");

    try {
      setSubmitting(true);

      const url =
        mode === "deposit"
          ? "/customer/cash/deposit"
          : "/customer/cash/withdraw";

      await axios.post(url, {
        accountId: Number(accountId),
        amount: Number(amount),
        description: description || null,
      });

      setAmount("");
      setDescription("");

      await loadAccounts();
      alert(mode === "deposit" ? "Deposit successful ✅" : "Withdrawal successful ✅");
    } catch (err) {
      console.error("cash submit error:", err);
      alert(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Cash operations</h1>
          <p className="text-xs text-slate-400">
            Deposit or withdraw cash (simulation) on your own accounts.
          </p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setMode("deposit")}
              className={`px-3 py-1.5 rounded-xl text-xs border ${
                mode === "deposit"
                  ? "bg-emerald-600 border-emerald-500 text-white"
                  : "bg-slate-950 border-slate-700 text-slate-300"
              }`}
            >
              Deposit
            </button>
            <button
              type="button"
              onClick={() => setMode("withdraw")}
              className={`px-3 py-1.5 rounded-xl text-xs border ${
                mode === "withdraw"
                  ? "bg-rose-600 border-rose-500 text-white"
                  : "bg-slate-950 border-slate-700 text-slate-300"
              }`}
            >
              Withdraw
            </button>
          </div>

          {loadingAcc ? (
            <p className="text-xs text-slate-400">Loading accounts…</p>
          ) : accounts.length === 0 ? (
            <p className="text-xs text-slate-500">No accounts found.</p>
          ) : (
            <>
              {/* mini account summary */}
              <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-950 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Selected</span>
                  <span className="text-slate-200 font-medium">
                    {selectedAccount
                      ? `${selectedAccount.accountType} • ${selectedAccount.currency}`
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-slate-400">Balance</span>
                  <span className="text-slate-100 font-semibold">
                    {selectedAccount
                      ? `${Number(selectedAccount.currentBalance || 0).toFixed(2)} ${selectedAccount.currency}`
                      : "—"}
                  </span>
                </div>
              </div>

              <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block mb-1 text-slate-300">Account</label>
                  <select
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                  >
                    <option value="">Select…</option>
                    {accounts.map((a) => (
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
                    placeholder={mode === "deposit" ? "Cash deposit" : "Cash withdrawal"}
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-60 ${
                      mode === "deposit"
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-rose-600 hover:bg-rose-700"
                    }`}
                  >
                    {submitting
                      ? "Processing…"
                      : mode === "deposit"
                      ? "Deposit cash"
                      : "Withdraw cash"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}
