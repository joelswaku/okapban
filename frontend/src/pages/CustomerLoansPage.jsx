

import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";
import { PiggyBank, CalendarDays } from "lucide-react";

export default function CustomerLoansPage() {
  const [loans, setLoans] = useState([]);
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loadingLoans, setLoadingLoans] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    fromAccountId: "",
  });
  const [accounts, setAccounts] = useState([]);
  const [sendingPayment, setSendingPayment] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingLoans(true);
        const [loanRes, accRes] = await Promise.all([
          axios.get("/customer/loans"),
          axios.get("/customer/accounts"),
        ]);
        setLoans(loanRes.data?.loans || []);
        setAccounts(accRes.data?.accounts || []);
      } catch (err) {
        console.error("CustomerLoans load error:", err);
      } finally {
        setLoadingLoans(false);
      }
    };
    load();
  }, []);

  const loadPayments = async (loanId) => {
    try {
      setLoadingPayments(true);
      const res = await axios.get(`/customer/loans/${loanId}/payments`);
      setPayments(res.data?.payments || []);
    } catch (err) {
      console.error("Load loan payments error:", err);
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleSelectLoan = (loanId) => {
    setSelectedLoanId(loanId);
    setPayments([]);
    if (loanId) {
      loadPayments(loanId);
      setPaymentForm((prev) => ({ ...prev, amount: "", fromAccountId: "" }));
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!selectedLoanId) {
      toast.error("Select a loan first");
      return;
    }
    if (!paymentForm.fromAccountId || !paymentForm.amount) {
      toast.error("Choose an account and amount");
      return;
    }

    setSendingPayment(true);
    try {
      await axios.post(`/customer/loans/${selectedLoanId}/payments`, {
        amount: Number(paymentForm.amount),
        fromAccountId: Number(paymentForm.fromAccountId),
      });

      toast.success("Loan payment submitted");
      // refresh selected loan and payments
      const loanRes = await axios.get("/customer/loans");
      setLoans(loanRes.data?.loans || []);
      await loadPayments(selectedLoanId);
      setPaymentForm({ amount: "", fromAccountId: "" });
    } catch (err) {
      console.error("Loan payment error:", err);
      const msg =
        err.response?.data?.message || "Failed to submit loan payment";
      toast.error(msg);
    } finally {
      setSendingPayment(false);
    }
  };

  const selectedLoan = loans.find((l) => l.id === selectedLoanId);

  return (
    <CustomerLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center">
            <PiggyBank size={18} className="text-emerald-300" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-50">Loans</h1>
            <p className="text-xs text-slate-400">
              View your Okapi loans, balances and upcoming payments.
            </p>
          </div>
        </div>

        {/* loans list */}
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-5">
          <div className="space-y-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  Your loans
                </h2>
                <span className="text-[11px] text-slate-400">
                  {loans.length} active
                </span>
              </div>

              {loadingLoans ? (
                <div className="text-slate-400 text-xs">Loading loans…</div>
              ) : loans.length === 0 ? (
                <div className="text-slate-400 text-xs">
                  You don’t have any loans with Okapi yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {loans.map((loan) => {
                    const isSelected = loan.id === selectedLoanId;
                    return (
                      <button
                        key={loan.id}
                        type="button"
                        onClick={() => handleSelectLoan(loan.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition ${
                          isSelected
                            ? "border-emerald-500/60 bg-slate-950"
                            : "border-slate-800 bg-slate-950/40 hover:bg-slate-950/80"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-slate-100 font-medium">
                              {loan.loanType || "Loan"} •{" "}
                              {loan.currency || "USD"}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Started{" "}
                              {loan.createdAt
                                ? new Date(loan.createdAt).toLocaleDateString()
                                : "—"}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[11px] text-slate-400">
                              Outstanding
                            </div>
                            <div className="font-semibold text-slate-100">
                              {loan.outstandingPrincipal?.toLocaleString()}{" "}
                              {loan.currency || "USD"}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Rate {loan.interestRate}% • {loan.status}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* payments list */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  Payment history
                </h2>
                {selectedLoan && (
                  <span className="text-[11px] text-slate-400">
                    Loan #{selectedLoan.id}
                  </span>
                )}
              </div>

              {!selectedLoan ? (
                <div className="text-slate-400 text-xs">
                  Select a loan to view payments.
                </div>
              ) : loadingPayments ? (
                <div className="text-slate-400 text-xs">Loading payments…</div>
              ) : payments.length === 0 ? (
                <div className="text-slate-400 text-xs">
                  No payments recorded yet for this loan.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-auto">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div>
                        <div className="text-slate-100 font-medium">
                          {p.amount?.toLocaleString()} {p.currency || "USD"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(p.paymentDate).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-slate-400">
                        <div>
                          Principal: {p.principalComponent?.toLocaleString?.()}
                        </div>
                        <div>Interest: {p.interestComponent?.toLocaleString?.()}</div>
                        <div className="mt-1 capitalize">{p.paymentMethod}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* right: next payment / make payment */}
          <div className="space-y-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-1">
                  <CalendarDays size={14} className="text-emerald-300" />
                  Next payment
                </h2>
              </div>

              {!selectedLoan ? (
                <div className="text-slate-400 text-xs">
                  Select a loan to see the next due date.
                </div>
              ) : (
                <>
                  <div className="text-slate-300 text-sm font-semibold">
                    {selectedLoan.nextDueAmount
                      ? `${selectedLoan.nextDueAmount.toLocaleString()} ${
                          selectedLoan.currency || "USD"
                        }`
                      : "No amount scheduled"}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Due date:{" "}
                    {selectedLoan.nextDueDate
                      ? new Date(
                          selectedLoan.nextDueDate
                        ).toLocaleDateString()
                      : "Not scheduled"}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Minimum amount and dates depend on your contract.
                  </div>
                </>
              )}
            </div>

            <form
              onSubmit={handlePay}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs space-y-3"
            >
              <h2 className="text-sm font-semibold text-slate-100">
                Make a payment
              </h2>
              {!selectedLoan ? (
                <div className="text-slate-400 text-xs">
                  Select a loan from the left to pay.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-slate-300 mb-1">
                      From account
                    </label>
                    <select
                      value={paymentForm.fromAccountId}
                      onChange={(e) =>
                        setPaymentForm((prev) => ({
                          ...prev,
                          fromAccountId: e.target.value,
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
                    >
                      <option value="">Select account</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.accountType} • {a.accountNumber} •{" "}
                          {a.currentBalance} {a.currency}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">
                      Amount
                    </label>
                    <input
                      type="number"
                      value={paymentForm.amount}
                      onChange={(e) =>
                        setPaymentForm((prev) => ({
                          ...prev,
                          amount: e.target.value,
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs"
                      placeholder="0.00"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendingPayment}
                    className="w-full mt-1 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 disabled:opacity-60"
                  >
                    {sendingPayment ? "Processing…" : "Pay loan"}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
