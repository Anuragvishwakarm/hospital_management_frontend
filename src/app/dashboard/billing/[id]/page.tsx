"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { billingAPI } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime, statusColor } from "@/lib/utils";
import {
  ArrowLeft, Loader2, IndianRupee, CheckCircle,
  X, CreditCard, Smartphone, Banknote, Shield, FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const PAYMENT_MODES = [
  { value: "cash",      label: "Cash",      icon: Banknote },
  { value: "upi",       label: "UPI",       icon: Smartphone },
  { value: "card",      label: "Card",      icon: CreditCard },
  { value: "insurance", label: "Insurance", icon: Shield },
];

export default function BillDetailPage() {
  const params = useParams();
  const billId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router = useRouter();

  const [bill, setBill]           = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm]     = useState({ amount: "", payment_mode: "cash", reference_no: "", notes: "" });
  const [paying, setPaying]       = useState(false);

  const fetchBill = async () => {
    if (!billId || isNaN(billId)) { toast.error("Invalid bill ID"); router.push("/dashboard/billing"); return; }
    setLoading(true);
    try {
      const res = await billingAPI.get(billId);
      setBill(res.data);
      setPayForm((f) => ({ ...f, amount: res.data.due_amount?.toString() || "" }));
    } catch {
      toast.error("Bill not found");
      router.push("/dashboard/billing");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchBill(); }, [billId]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payForm.amount || Number(payForm.amount) <= 0) { toast.error("Enter valid amount"); return; }
    setPaying(true);
    try {
      await billingAPI.pay(billId, {
        amount:       Number(payForm.amount),
        payment_mode: payForm.payment_mode,
        reference_no: payForm.reference_no || undefined,
        notes:        payForm.notes || undefined,
      });
      toast.success("Payment recorded!");
      setShowPayModal(false);
      fetchBill();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Payment failed");
    } finally { setPaying(false); }
  };

  const handleCancel = async () => {
    if (!confirm("Cancel this bill?")) return;
    try {
      await billingAPI.cancel(billId);
      toast.success("Bill cancelled");
      fetchBill();
    } catch { toast.error("Failed to cancel"); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!bill) return null;

  const isPaid       = bill.status === "paid";
  const isCancelled  = bill.status === "cancelled";
  const canPay       = !isPaid && !isCancelled;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/billing" className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Bill Detail</h1>
            <p className="text-gray-500 text-sm font-mono">{bill.bill_number}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/dashboard/billing/${billId}/invoice`}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <FileText size={15} /> View Invoice
          </Link>
          {canPay && (
            <button onClick={() => setShowPayModal(true)}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700">
              <IndianRupee size={15} /> Record Payment
            </button>
          )}
          {canPay && (
            <button onClick={handleCancel}
              className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-100 border border-red-200">
              <X size={15} /> Cancel Bill
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Bill Info + Items */}
        <div className="lg:col-span-2 space-y-5">

          {/* Bill Info Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{bill.patient_name}</h2>
                <p className="text-sm text-gray-400">Patient</p>
              </div>
              <span className={`text-sm px-3 py-1.5 rounded-full font-semibold capitalize ${statusColor(bill.status)}`}>
                {bill.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              {[
                { label: "Bill Number", value: bill.bill_number, mono: true },
                { label: "Created",     value: formatDate(bill.created_at) },
                { label: "Appointment", value: bill.appointment_id ? `#${bill.appointment_id}` : "—" },
                { label: "Status",      value: bill.status },
              ].map((f) => (
                <div key={f.label}>
                  <p className="text-xs text-gray-400 mb-0.5">{f.label}</p>
                  <p className={`font-medium text-gray-800 ${f.mono ? "font-mono" : ""}`}>{f.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bill Items */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">Bill Items</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Description", "Category", "Qty", "Unit Price", "Total"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {bill.items?.map((item: any) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{item.description}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded capitalize">
                        {item.category || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{item.quantity}</td>
                    <td className="px-4 py-3 text-gray-600">{formatCurrency(item.unit_price)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{formatCurrency(item.total_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Payment History */}
          {bill.payments?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800">Payment History</h3>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {["Date & Time", "Mode", "Reference", "Amount"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bill.payments.map((pmt: any) => (
                    <tr key={pmt.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-600">{formatDateTime(pmt.paid_at)}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded capitalize font-medium">
                          {pmt.payment_mode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 font-mono text-xs">{pmt.reference_no || "—"}</td>
                      <td className="px-4 py-3 font-bold text-green-600">{formatCurrency(pmt.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right — Summary */}
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Amount Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(bill.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Discount</span>
                <span className="text-red-500">-{formatCurrency(bill.discount)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>GST ({bill.gst_percent}%)</span>
                <span>{formatCurrency(bill.gst_amount)}</span>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-base text-gray-900">
                <span>Total</span>
                <span>{formatCurrency(bill.total_amount)}</span>
              </div>
            </div>

            {/* Payment Status */}
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Paid</span>
                <span className="text-green-600 font-semibold">{formatCurrency(bill.paid_amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Due</span>
                <span className={`font-bold text-lg ${Number(bill.due_amount) > 0 ? "text-red-600" : "text-green-600"}`}>
                  {formatCurrency(bill.due_amount)}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 mt-2">
                <div className="bg-green-500 h-2 rounded-full transition-all"
                  style={{ width: `${bill.total_amount > 0 ? Math.min((bill.paid_amount / bill.total_amount) * 100, 100) : 0}%` }} />
              </div>
              <p className="text-xs text-gray-400 text-right">
                {bill.total_amount > 0 ? Math.round((bill.paid_amount / bill.total_amount) * 100) : 0}% paid
              </p>
            </div>

            {/* Pay button */}
            {canPay && (
              <button onClick={() => setShowPayModal(true)}
                className="w-full mt-4 flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors">
                <IndianRupee size={15} /> Record Payment
              </button>
            )}
            {isPaid && (
              <div className="mt-4 flex items-center justify-center gap-2 bg-green-50 text-green-700 py-2.5 rounded-lg font-medium">
                <CheckCircle size={15} /> Fully Paid
              </div>
            )}
          </div>

          {/* Notes */}
          {bill.notes && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-800 mb-2">Notes</h3>
              <p className="text-sm text-gray-600">{bill.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Payment Modal ────────────────────────────────────────────────────── */}
      {showPayModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Record Payment</h2>
              <button onClick={() => setShowPayModal(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePay} className="px-6 py-5 space-y-4">
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (Due: {formatCurrency(bill.due_amount)}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">₹</span>
                  <input type="number" min={1} max={bill.due_amount} step="0.01"
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    className="w-full pl-7 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Mode *</label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_MODES.map((mode) => (
                    <button key={mode.value} type="button"
                      onClick={() => setPayForm({ ...payForm, payment_mode: mode.value })}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                        payForm.payment_mode === mode.value
                          ? "bg-green-600 text-white border-green-600"
                          : "bg-white text-gray-700 border-gray-200 hover:border-green-300"
                      }`}>
                      <mode.icon size={15} />
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference No */}
              {["upi", "card", "insurance"].includes(payForm.payment_mode) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {payForm.payment_mode === "upi" ? "UPI Transaction ID" :
                     payForm.payment_mode === "card" ? "Card Last 4 Digits" : "Insurance Ref No"}
                  </label>
                  <input value={payForm.reference_no}
                    onChange={(e) => setPayForm({ ...payForm, reference_no: e.target.value })}
                    placeholder={payForm.payment_mode === "card" ? "1234" : "Reference number"}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <input value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  placeholder="Any remarks..."
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={paying}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-60">
                  {paying && <Loader2 size={14} className="animate-spin" />}
                  {paying ? "Processing..." : "Confirm Payment"}
                </button>
                <button type="button" onClick={() => setShowPayModal(false)}
                  className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}