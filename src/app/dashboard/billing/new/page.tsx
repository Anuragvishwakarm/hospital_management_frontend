"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { billingAPI, patientAPI } from "@/lib/api";
import { Plus, Trash2, ArrowLeft, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const SERVICES = [
  { description: "OPD Consultation", category: "consultation", unit_price: 300 },
  { description: "Specialist Consultation", category: "consultation", unit_price: 500 },
  { description: "Blood Test (CBC)", category: "lab", unit_price: 350 },
  { description: "X-Ray", category: "procedure", unit_price: 600 },
  { description: "ECG", category: "procedure", unit_price: 400 },
  { description: "Dressing", category: "procedure", unit_price: 200 },
];

type Item = { description: string; category: string; quantity: number; unit_price: number };

export default function NewBillPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<any[]>([]);
  const [patientId, setPatientId] = useState("");
  const [discount, setDiscount] = useState(0);
  const [gstPercent, setGstPercent] = useState(18);
  const [items, setItems] = useState<Item[]>([
    { description: "", category: "consultation", quantity: 1, unit_price: 0 },
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    patientAPI.list({ limit: 100 }).then((r) => setPatients(r.data));
  }, []);

  const addItem = () => setItems([...items, { description: "", category: "consultation", quantity: 1, unit_price: 0 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof Item, val: any) =>
    setItems(items.map((item, idx) => idx === i ? { ...item, [field]: val } : item));

  const quickAdd = (svc: typeof SERVICES[0]) =>
    setItems([...items, { ...svc, quantity: 1 }]);

  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const taxable = subtotal - discount;
  const gstAmt = (taxable * gstPercent) / 100;
  const total = taxable + gstAmt;

  const handleSubmit = async () => {
    if (!patientId) { toast.error("Select a patient"); return; }
    if (items.some((i) => !i.description || i.unit_price <= 0)) {
      toast.error("Fill all item details"); return;
    }
    setLoading(true);
    try {
      await billingAPI.create({
        patient_id: Number(patientId),
        items, discount, gst_percent: gstPercent,
      });
      toast.success("Bill created!");
      router.push("/dashboard/billing");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create bill");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/billing" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Generate Bill</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Items */}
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

          {/* Quick Add */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-sm font-medium text-gray-700 mb-3">Quick Add Services</p>
            <div className="flex flex-wrap gap-2">
              {SERVICES.map((s) => (
                <button key={s.description} onClick={() => quickAdd(s)}
                  className="text-xs px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 font-medium">
                  + {s.description} (₹{s.unit_price})
                </button>
              ))}
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-gray-700">Bill Items</p>
              <button onClick={addItem} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                <Plus size={14} /> Add Item
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input value={item.description} onChange={(e) => updateItem(i, "description", e.target.value)}
                    placeholder="Description" className="col-span-5 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  <select value={item.category} onChange={(e) => updateItem(i, "category", e.target.value)}
                    className="col-span-2 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none">
                    {["consultation", "lab", "medicine", "procedure", "other"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input type="number" min={1} value={item.quantity} onChange={(e) => updateItem(i, "quantity", Number(e.target.value))}
                    className="col-span-2 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none text-center" />
                  <input type="number" min={0} value={item.unit_price} onChange={(e) => updateItem(i, "unit_price", Number(e.target.value))}
                    placeholder="Price" className="col-span-2 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none" />
                  <button onClick={() => removeItem(i)} className="col-span-1 p-1.5 text-red-400 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-800">Bill Summary</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Discount (₹)</label>
                <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">GST %</label>
                <select value={gstPercent} onChange={(e) => setGstPercent(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none">
                  {[0, 5, 12, 18].map((g) => <option key={g} value={g}>{g}%</option>)}
                </select>
              </div>
            </div>

            <div className="border-t pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-gray-600"><span>Discount</span><span>-₹{discount}</span></div>
              <div className="flex justify-between text-gray-600"><span>GST ({gstPercent}%)</span><span>₹{gstAmt.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold text-gray-900 text-base border-t pt-2">
                <span>Total</span><span>₹{total.toFixed(2)}</span>
              </div>
            </div>

            <button onClick={handleSubmit} disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Generate Bill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
