"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pharmacyAPI, patientAPI } from "@/lib/api";
import { ArrowLeft, Plus, Trash2, Loader2, Search, ShoppingCart } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function DispensePage() {
  const router = useRouter();
  const [patients, setPatients]     = useState<any[]>([]);
  const [medicines, setMedicines]   = useState<any[]>([]);
  const [patientId, setPatientId]   = useState("");
  const [cart, setCart]             = useState<any[]>([]);
  const [medSearch, setMedSearch]   = useState("");
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes]           = useState("");

  useEffect(() => {
    Promise.all([patientAPI.list({ limit: 100 }), pharmacyAPI.medicines()])
      .then(([p, m]) => { setPatients(p.data); setMedicines(m.data); })
      .catch(() => toast.error("Failed to load data"))
      .finally(() => setLoading(false));
  }, []);

  const filteredMeds = medicines.filter((m) =>
    m.name.toLowerCase().includes(medSearch.toLowerCase()) && m.stock_quantity > 0
  );

  const addToCart = (med: any) => {
    if (cart.find((c) => c.medicine_id === med.id)) {
      toast("Already in cart", { icon: "⚠️" }); return;
    }
    setCart([...cart, { medicine_id: med.id, name: med.name, quantity: 1,
      unit: med.unit, price: med.price_per_unit, max: med.stock_quantity }]);
  };

  const updateQty = (medId: number, qty: number) => {
    setCart(cart.map((c) => c.medicine_id === medId
      ? { ...c, quantity: Math.min(Math.max(1, qty), c.max) } : c));
  };

  const removeFromCart = (medId: number) => setCart(cart.filter((c) => c.medicine_id !== medId));

  const total = cart.reduce((s, c) => s + c.quantity * c.price, 0);

  const handleDispense = async () => {
    if (!patientId) { toast.error("Select a patient"); return; }
    if (cart.length === 0) { toast.error("Add medicines to cart"); return; }
    setSubmitting(true);
    try {
      await pharmacyAPI.dispense({
        patient_id: Number(patientId),
        items: cart.map((c) => ({ medicine_id: c.medicine_id, quantity: c.quantity })),
        notes: notes || undefined,
      });
      toast.success("Medicines dispensed successfully!");
      router.push("/dashboard/pharmacy");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Dispense failed");
    } finally { setSubmitting(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/pharmacy" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dispense Medicines</h1>
          <p className="text-gray-500 text-sm">Issue medicines to a patient</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Medicine Selection */}
        <div className="lg:col-span-2 space-y-4">
          {/* Patient */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">Patient *</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.first_name} {p.last_name} — {p.phone}</option>
              ))}
            </select>
          </div>

          {/* Medicine Search */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="font-semibold text-gray-800 mb-2">Select Medicines</p>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={medSearch} onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Search medicines..."
                  className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
              {filteredMeds.length === 0 ? (
                <p className="text-center py-8 text-gray-400 text-sm">No medicines found in stock</p>
              ) : filteredMeds.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{m.name}</p>
                    <p className="text-xs text-gray-400">
                      Stock: {m.stock_quantity} {m.unit} · ₹{m.price_per_unit}/{m.unit}
                    </p>
                  </div>
                  <button onClick={() => addToCart(m)}
                    className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      cart.find((c) => c.medicine_id === m.id)
                        ? "bg-green-100 text-green-700 cursor-default"
                        : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                    }`}>
                    {cart.find((c) => c.medicine_id === m.id) ? "Added ✓" : <><Plus size={12} /> Add</>}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              rows={2} placeholder="Any instructions or remarks..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>

        {/* Right — Cart */}
        <div>
          <div className="bg-white rounded-xl border border-gray-200 p-5 sticky top-6">
            <div className="flex items-center gap-2 mb-4">
              <ShoppingCart size={18} className="text-blue-600" />
              <h3 className="font-semibold text-gray-800">Dispense Cart</h3>
              {cart.length > 0 && (
                <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">{cart.length}</span>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">Cart is empty</p>
                <p className="text-xs text-gray-300 mt-0.5">Add medicines from the list</p>
              </div>
            ) : (
              <div className="space-y-3 mb-4">
                {cart.map((item) => (
                  <div key={item.medicine_id} className="border border-gray-100 rounded-xl p-3">
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm font-medium text-gray-800 leading-tight">{item.name}</p>
                      <button onClick={() => removeFromCart(item.medicine_id)}
                        className="text-red-400 hover:text-red-600 ml-2 shrink-0">
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(item.medicine_id, item.quantity - 1)}
                          className="w-6 h-6 bg-gray-100 rounded text-gray-600 hover:bg-gray-200 font-bold text-sm flex items-center justify-center">
                          −
                        </button>
                        <span className="text-sm font-semibold w-8 text-center">{item.quantity}</span>
                        <button onClick={() => updateQty(item.medicine_id, item.quantity + 1)}
                          className="w-6 h-6 bg-gray-100 rounded text-gray-600 hover:bg-gray-200 font-bold text-sm flex items-center justify-center">
                          +
                        </button>
                        <span className="text-xs text-gray-400">{item.unit}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-800">
                        ₹{(item.quantity * item.price).toFixed(0)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Max: {item.max} · ₹{item.price}/{item.unit}</p>
                  </div>
                ))}
              </div>
            )}

            {cart.length > 0 && (
              <div className="border-t pt-3 mb-4">
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>{cart.length} item(s)</span>
                  <span>{cart.reduce((s, c) => s + c.quantity, 0)} units</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 text-base">
                  <span>Total</span>
                  <span>₹{total.toFixed(0)}</span>
                </div>
              </div>
            )}

            <button onClick={handleDispense}
              disabled={submitting || cart.length === 0 || !patientId}
              className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-60 transition-colors">
              {submitting && <Loader2 size={14} className="animate-spin" />}
              {submitting ? "Dispensing..." : "Confirm Dispense"}
            </button>
            <Link href="/dashboard/pharmacy"
              className="block text-center text-sm text-gray-500 hover:text-gray-700 mt-3">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}