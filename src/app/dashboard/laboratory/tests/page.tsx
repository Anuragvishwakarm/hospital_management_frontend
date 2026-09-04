"use client";
import { useEffect, useState } from "react";
import { labAPI } from "@/lib/api";
import { Plus, Search, X, Loader2, FlaskConical, Edit2, Save } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const INITIAL_FORM = {
  name: "", code: "", category: "", price: 0,
  normal_range: "", unit: "", description: "",
};

export default function LabTestsPage() {
  const [tests, setTests]       = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch]     = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId]     = useState<number | null>(null);
  const [form, setForm]         = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const [t, c] = await Promise.all([
        labAPI.tests({ search: search || undefined, category: filterCat || undefined }),
        labAPI.categories(),
      ]);
      setTests(t.data);
      setCategories(c.data.categories || []);
    } catch { toast.error("Failed to load tests"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTests(); }, [filterCat]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchTests(); };

  const openCreate = () => { setForm(INITIAL_FORM); setEditId(null); setShowModal(true); };
  const openEdit   = (t: any) => {
    setForm({
      name: t.name, code: t.code || "", category: t.category || "",
      price: t.price || 0, normal_range: t.normal_range || "",
      unit: t.unit || "", description: t.description || "",
    });
    setEditId(t.id);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) { toast.error("Test name required"); return; }
    setSubmitting(true);
    try {
      if (editId) {
        await labAPI.updateTest(editId, { ...form, price: Number(form.price) });
        toast.success("Test updated!");
      } else {
        await labAPI.createTest({ ...form, price: Number(form.price) });
        toast.success("Test added!");
      }
      setShowModal(false);
      fetchTests();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally { setSubmitting(false); }
  };

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const CAT_COLOR: Record<string, string> = {
    Haematology:   "bg-red-100 text-red-700",
    Biochemistry:  "bg-blue-100 text-blue-700",
    Microbiology:  "bg-green-100 text-green-700",
    Radiology:     "bg-purple-100 text-purple-700",
    Pathology:     "bg-orange-100 text-orange-700",
    Immunology:    "bg-pink-100 text-pink-700",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/laboratory" className="text-gray-500 hover:text-gray-700 text-sm">
            ← Lab Orders
          </Link>
          <span className="text-gray-300">/</span>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Test Catalog</h1>
            <p className="text-gray-500 text-sm">Manage available lab tests</p>
          </div>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Add Test
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tests..."
              className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm">Search</button>
        </form>

        {/* Category filter */}
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setFilterCat("")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              !filterCat ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}>All</button>
          {categories.map((cat) => (
            <button key={cat} onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterCat === cat ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <span>{tests.length} tests found</span>
        {filterCat && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs">{filterCat}</span>}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : tests.length === 0 ? (
          <div className="text-center py-16">
            <FlaskConical size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No tests found</p>
            <p className="text-gray-400 text-sm mt-1">Click "Add Test" to add lab tests</p>
            <button onClick={openCreate}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              Add First Test
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["Test Name", "Code", "Category", "Normal Range", "Unit", "Price", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tests.map((t: any) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{t.name}</p>
                    {t.description && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{t.description}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{t.code || "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    {t.category ? (
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        CAT_COLOR[t.category] || "bg-gray-100 text-gray-600"
                      }`}>{t.category}</span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{t.normal_range || "—"}</td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{t.unit || "—"}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800">₹{t.price || 0}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(t)}
                      className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200" title="Edit">
                      <Edit2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">
                {editId ? "Edit Lab Test" : "Add Lab Test"}
              </h2>
              <button onClick={() => setShowModal(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Test Name *</label>
                <input value={form.name} onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Complete Blood Count"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Test Code</label>
                  <input value={form.code} onChange={(e) => set("code", e.target.value)}
                    placeholder="e.g. CBC, LFT"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => set("category", e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select category</option>
                    {["Haematology","Biochemistry","Microbiology","Radiology","Pathology","Immunology","Other"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Normal Range</label>
                  <input value={form.normal_range} onChange={(e) => set("normal_range", e.target.value)}
                    placeholder="e.g. 4.5–5.5 million/μL"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                  <input value={form.unit} onChange={(e) => set("unit", e.target.value)}
                    placeholder="e.g. mg/dL, g/L"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
                <input type="number" min={0} value={form.price} onChange={(e) => set("price", e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => set("description", e.target.value)}
                  rows={2} placeholder="Brief description..."
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {editId ? "Update Test" : "Add Test"}
                </button>
                <button type="button" onClick={() => setShowModal(false)}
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