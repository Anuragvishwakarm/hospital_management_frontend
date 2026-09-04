"use client";
import { useEffect, useState } from "react";
import { pharmacyAPI } from "@/lib/api";
import {
  Plus, Search, AlertTriangle, Package, Pill,
  X, Loader2, Edit2, Save, ChevronDown, ChevronUp,
  ShoppingCart, BarChart3,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const TABS = ["Inventory", "Low Stock", "Dispense Orders"];

const CATEGORIES = ["Tablet", "Capsule", "Syrup", "Injection", "Cream", "Drops", "Inhaler", "Other"];

const INITIAL_MED = {
  name: "", generic_name: "", category: "", manufacturer: "",
  unit: "strip", price_per_unit: 0, stock_quantity: 0,
  low_stock_threshold: 10, hsn_code: "", gst_percent: 12,
};

export default function PharmacyPage() {
  const [tab, setTab]               = useState("Inventory");
  const [medicines, setMedicines]   = useState<any[]>([]);
  const [dispenseOrders, setDispenseOrders] = useState<any[]>([]);
  const [search, setSearch]         = useState("");
  const [catFilter, setCatFilter]   = useState("");
  const [loading, setLoading]       = useState(true);
  const [showAddMed, setShowAddMed] = useState(false);
  const [editMed, setEditMed]       = useState<any>(null);
  const [medForm, setMedForm]       = useState(INITIAL_MED);
  const [submitting, setSubmitting] = useState(false);
  const [expandStock, setExpandStock] = useState<number | null>(null);
  const [stockForm, setStockForm]   = useState({ batch_number: "", expiry_date: "", quantity: 0, purchase_price: 0 });
  const [addingStock, setAddingStock] = useState(false);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchMeds = async () => {
    setLoading(true);
    try {
      const res = tab === "Low Stock"
        ? await pharmacyAPI.lowStock()
        : await pharmacyAPI.medicines({ search: search || undefined, category: catFilter || undefined });
      setMedicines(res.data);
    } catch { toast.error("Failed to load medicines"); }
    finally { setLoading(false); }
  };

  const fetchDispense = async () => {
    setLoading(true);
    try {
      const res = await pharmacyAPI.dispenseList();
      setDispenseOrders(res.data);
    } catch { toast.error("Failed to load dispense orders"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (tab === "Dispense Orders") fetchDispense();
    else fetchMeds();
  }, [tab, catFilter]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchMeds(); };

  // ── Add / Edit Medicine ──────────────────────────────────────────────────
  const openAdd = () => { setMedForm(INITIAL_MED); setEditMed(null); setShowAddMed(true); };
  const openEdit = (m: any) => {
    setMedForm({
      name: m.name, generic_name: m.generic_name || "", category: m.category || "",
      manufacturer: m.manufacturer || "", unit: m.unit || "strip",
      price_per_unit: m.price_per_unit || 0, stock_quantity: m.stock_quantity || 0,
      low_stock_threshold: m.low_stock_threshold || 10, hsn_code: m.hsn_code || "",
      gst_percent: m.gst_percent || 12,
    });
    setEditMed(m);
    setShowAddMed(true);
  };

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medForm.name) { toast.error("Medicine name required"); return; }
    setSubmitting(true);
    try {
      if (editMed) {
        await pharmacyAPI.updateMed(editMed.id, {
          name: medForm.name, generic_name: medForm.generic_name,
          category: medForm.category, manufacturer: medForm.manufacturer,
          unit: medForm.unit, price_per_unit: Number(medForm.price_per_unit),
          low_stock_threshold: Number(medForm.low_stock_threshold),
        });
        toast.success("Medicine updated!");
      } else {
        await pharmacyAPI.createMed({
          ...medForm,
          price_per_unit: Number(medForm.price_per_unit),
          stock_quantity:  Number(medForm.stock_quantity),
          low_stock_threshold: Number(medForm.low_stock_threshold),
          gst_percent: Number(medForm.gst_percent),
        });
        toast.success("Medicine added!");
      }
      setShowAddMed(false);
      fetchMeds();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally { setSubmitting(false); }
  };

  // ── Add Stock ────────────────────────────────────────────────────────────
  const handleAddStock = async (medId: number) => {
    if (!stockForm.batch_number || !stockForm.expiry_date || !stockForm.quantity) {
      toast.error("Fill all stock fields"); return;
    }
    setAddingStock(true);
    try {
      await pharmacyAPI.addStock(medId, {
        ...stockForm,
        quantity:       Number(stockForm.quantity),
        purchase_price: Number(stockForm.purchase_price),
      });
      toast.success("Stock added!");
      setExpandStock(null);
      setStockForm({ batch_number: "", expiry_date: "", quantity: 0, purchase_price: 0 });
      fetchMeds();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to add stock");
    } finally { setAddingStock(false); }
  };

  const set = (k: string, v: any) => setMedForm((f) => ({ ...f, [k]: v }));

  const totalMeds   = medicines.length;
  const lowStockCnt = medicines.filter((m) => m.is_low_stock).length;
  const totalValue  = medicines.reduce((s, m) => s + (m.stock_quantity * m.price_per_unit), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pharmacy</h1>
          <p className="text-gray-500 text-sm">Medicine inventory and dispense management</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/pharmacy/dispense"
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <ShoppingCart size={15} /> Dispense
          </Link>
          <button onClick={openAdd}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={15} /> Add Medicine
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Medicines", value: totalMeds,              icon: Pill,          color: "bg-blue-500" },
          { label: "Low Stock",       value: lowStockCnt,            icon: AlertTriangle, color: lowStockCnt > 0 ? "bg-orange-500" : "bg-gray-400" },
          { label: "Inventory Value", value: `₹${totalValue.toFixed(0)}`, icon: BarChart3, color: "bg-green-500" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
              <s.icon size={18} className="text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t}
            {t === "Low Stock" && lowStockCnt > 0 && (
              <span className="ml-1.5 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full">{lowStockCnt}</span>
            )}
          </button>
        ))}
      </div>

      {/* Search + Filter — Inventory only */}
      {tab !== "Dispense Orders" && (
        <div className="flex items-center gap-3 flex-wrap">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicines..."
                className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <button type="submit" className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm">Search</button>
          </form>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setCatFilter("")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${!catFilter ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
              All
            </button>
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCatFilter(c)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg ${catFilter === c ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Inventory / Low Stock Table ──────────────────────────────────── */}
      {tab !== "Dispense Orders" && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
            </div>
          ) : medicines.length === 0 ? (
            <div className="text-center py-16">
              <Pill size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No medicines found</p>
              <button onClick={openAdd}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                Add First Medicine
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Medicine", "Category", "Stock", "Unit", "Price", "Value", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {medicines.map((m: any) => (
                  <>
                    <tr key={m.id} className={`border-b border-gray-50 hover:bg-gray-50 ${m.is_low_stock ? "bg-orange-50/30" : ""}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{m.name}</p>
                        {m.generic_name && <p className="text-xs text-gray-400">{m.generic_name}</p>}
                        {m.manufacturer && <p className="text-xs text-gray-300">{m.manufacturer}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded capitalize">{m.category || "—"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-lg font-bold ${m.is_low_stock ? "text-red-600" : "text-gray-800"}`}>
                          {m.stock_quantity}
                        </span>
                        {m.is_low_stock && <AlertTriangle size={13} className="inline ml-1 text-orange-500" />}
                        <p className="text-xs text-gray-400">min: {m.low_stock_threshold}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{m.unit}</td>
                      <td className="px-4 py-3 font-semibold text-gray-800">₹{m.price_per_unit}</td>
                      <td className="px-4 py-3 text-gray-600">
                        ₹{(m.stock_quantity * m.price_per_unit).toFixed(0)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          m.is_low_stock ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                        }`}>
                          {m.is_low_stock ? "Low Stock" : "In Stock"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(m)}
                            className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200" title="Edit">
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => {
                              setExpandStock(expandStock === m.id ? null : m.id);
                              setStockForm({ batch_number: "", expiry_date: "", quantity: 0, purchase_price: 0 });
                            }}
                            className="p-1.5 bg-green-100 text-green-600 rounded-lg hover:bg-green-200" title="Add Stock">
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Inline Add Stock Row */}
                    {expandStock === m.id && (
                      <tr key={`stock-${m.id}`} className="bg-green-50 border-b border-green-100">
                        <td colSpan={8} className="px-4 py-4">
                          <div className="flex items-end gap-3 flex-wrap">
                            <p className="text-sm font-medium text-green-700 w-full mb-1">
                              Add Stock — {m.name}
                            </p>
                            {[
                              { label: "Batch No *",       key: "batch_number",   type: "text",   placeholder: "BATCH001",     w: "w-32" },
                              { label: "Expiry Date *",    key: "expiry_date",    type: "date",   placeholder: "",             w: "w-36" },
                              { label: "Qty *",            key: "quantity",       type: "number", placeholder: "0",            w: "w-20" },
                              { label: "Purchase Price ₹", key: "purchase_price", type: "number", placeholder: "0",            w: "w-28" },
                            ].map((f) => (
                              <div key={f.key}>
                                <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                                <input type={f.type} placeholder={f.placeholder}
                                  value={(stockForm as any)[f.key]}
                                  onChange={(e) => setStockForm({ ...stockForm, [f.key]: e.target.value })}
                                  className={`${f.w} px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500`} />
                              </div>
                            ))}
                            <div className="flex gap-2 mt-4">
                              <button onClick={() => handleAddStock(m.id)} disabled={addingStock}
                                className="flex items-center gap-1.5 bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60">
                                {addingStock && <Loader2 size={13} className="animate-spin" />}
                                Save Stock
                              </button>
                              <button onClick={() => setExpandStock(null)}
                                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                                Cancel
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Dispense Orders Tab ──────────────────────────────────────────── */}
      {tab === "Dispense Orders" && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">Dispense History ({dispenseOrders.length})</h3>
            <Link href="/dashboard/pharmacy/dispense"
              className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 font-medium">
              + New Dispense
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
            </div>
          ) : dispenseOrders.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">No dispense orders yet</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Order #", "Patient", "Items", "Total Amount", "Dispensed At"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {dispenseOrders.map((o: any) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">#{o.id}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">Patient #{o.patient_id}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {o.items?.slice(0, 3).map((item: any) => (
                          <span key={item.id} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                            {item.medicine_name} x{item.quantity}
                          </span>
                        ))}
                        {o.items?.length > 3 && (
                          <span className="text-xs text-gray-400">+{o.items.length - 3} more</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-800">₹{o.total_amount}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{o.dispensed_at?.slice(0, 16).replace("T", " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Add / Edit Medicine Modal ────────────────────────────────────── */}
      {showAddMed && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">
                {editMed ? "Edit Medicine" : "Add New Medicine"}
              </h2>
              <button onClick={() => setShowAddMed(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveMed} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name *</label>
                <input value={medForm.name} onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Paracetamol 500mg"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Generic Name</label>
                  <input value={medForm.generic_name} onChange={(e) => set("generic_name", e.target.value)}
                    placeholder="e.g. Acetaminophen"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={medForm.category} onChange={(e) => set("category", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer</label>
                  <input value={medForm.manufacturer} onChange={(e) => set("manufacturer", e.target.value)}
                    placeholder="e.g. Cipla Ltd"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                  <select value={medForm.unit} onChange={(e) => set("unit", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {["strip","bottle","vial","tube","sachet","piece","box"].map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price per Unit (₹)</label>
                  <input type="number" min={0} value={medForm.price_per_unit} onChange={(e) => set("price_per_unit", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Low Stock Alert</label>
                  <input type="number" min={1} value={medForm.low_stock_threshold} onChange={(e) => set("low_stock_threshold", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {!editMed && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Opening Stock</label>
                    <input type="number" min={0} value={medForm.stock_quantity} onChange={(e) => set("stock_quantity", e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">GST %</label>
                  <select value={medForm.gst_percent} onChange={(e) => set("gst_percent", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {[0, 5, 12, 18].map((g) => <option key={g} value={g}>{g}%</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">HSN Code</label>
                  <input value={medForm.hsn_code} onChange={(e) => set("hsn_code", e.target.value)}
                    placeholder="e.g. 30049099"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {editMed ? "Update Medicine" : "Add Medicine"}
                </button>
                <button type="button" onClick={() => setShowAddMed(false)}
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