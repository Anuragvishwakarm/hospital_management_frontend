"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { labAPI, patientAPI, doctorAPI, appointmentAPI } from "@/lib/api";
import { ArrowLeft, Plus, Trash2, Loader2, FlaskConical } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function NewLabOrderPage() {
  const router = useRouter();
  const [patients, setPatients]   = useState<any[]>([]);
  const [doctors, setDoctors]     = useState<any[]>([]);
  const [tests, setTests]         = useState<any[]>([]);
  const [selectedTests, setSelectedTests] = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patient_id: "", doctor_id: "", appointment_id: "", notes: "",
  });

  useEffect(() => {
    Promise.all([
      patientAPI.list({ limit: 100 }),
      doctorAPI.list(),
      labAPI.tests(),
    ]).then(([p, d, t]) => {
      setPatients(p.data);
      setDoctors(d.data);
      setTests(t.data);
    }).catch(() => toast.error("Failed to load data"))
    .finally(() => setLoading(false));
  }, []);

  const addTest = (test: any) => {
    if (selectedTests.find((t) => t.id === test.id)) {
      toast("Already added", { icon: "⚠️" }); return;
    }
    setSelectedTests([...selectedTests, test]);
  };

  const removeTest = (id: number) => setSelectedTests(selectedTests.filter((t) => t.id !== id));

  const totalPrice = selectedTests.reduce((s, t) => s + Number(t.price || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id) { toast.error("Select a patient"); return; }
    if (selectedTests.length === 0) { toast.error("Add at least one test"); return; }
    setSubmitting(true);
    try {
      await labAPI.createOrder({
        patient_id:     Number(form.patient_id),
        doctor_id:      form.doctor_id ? Number(form.doctor_id) : undefined,
        appointment_id: form.appointment_id ? Number(form.appointment_id) : undefined,
        test_ids:       selectedTests.map((t) => t.id),
        notes:          form.notes || undefined,
      });
      toast.success("Lab order created!");
      router.push("/dashboard/laboratory");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create order");
    } finally { setSubmitting(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
    </div>
  );

  const CAT_COLOR: Record<string, string> = {
    Haematology:  "bg-red-100 text-red-700",
    Biochemistry: "bg-blue-100 text-blue-700",
    Microbiology: "bg-green-100 text-green-700",
    Radiology:    "bg-purple-100 text-purple-700",
    Pathology:    "bg-orange-100 text-orange-700",
    Immunology:   "bg-pink-100 text-pink-700",
  };

  // Group tests by category
  const grouped = tests.reduce((acc: any, t: any) => {
    const cat = t.category || "Other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/laboratory" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Lab Order</h1>
          <p className="text-gray-500 text-sm">Create a laboratory test order</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left — Test selection */}
          <div className="lg:col-span-2 space-y-4">

            {/* Patient + Doctor */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
              <h3 className="font-semibold text-gray-800">Order Details</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select patient</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name} — {p.phone}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Referred by Doctor</label>
                  <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select doctor (optional)</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Any notes..."
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>

            {/* Test Catalog */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800">Select Tests</h3>
                <p className="text-xs text-gray-400 mt-0.5">Click on a test to add it to the order</p>
              </div>

              {tests.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-400 text-sm">No tests in catalog.</p>
                  <Link href="/dashboard/laboratory/tests"
                    className="text-blue-600 text-sm hover:underline mt-1 block">
                    Add tests to catalog →
                  </Link>
                </div>
              ) : (
                <div className="p-4 space-y-4">
                  {Object.entries(grouped).map(([cat, catTests]: any) => (
                    <div key={cat}>
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">{cat}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {catTests.map((t: any) => {
                          const selected = !!selectedTests.find((s) => s.id === t.id);
                          return (
                            <button key={t.id} type="button" onClick={() => addTest(t)}
                              className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-all text-left ${
                                selected
                                  ? "bg-blue-600 text-white border-blue-600"
                                  : "bg-white hover:border-blue-300 hover:bg-blue-50 border-gray-200"
                              }`}>
                              <div>
                                <p className="font-medium">{t.name}</p>
                                {t.code && <p className={`text-xs ${selected ? "text-blue-200" : "text-gray-400"}`}>{t.code}</p>}
                              </div>
                              <span className={`text-xs font-semibold ml-2 shrink-0 ${selected ? "text-blue-100" : "text-gray-600"}`}>
                                ₹{t.price || 0}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right — Order Summary */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5 sticky top-6">
              <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>

              {selectedTests.length === 0 ? (
                <div className="text-center py-6">
                  <FlaskConical size={32} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-gray-400">No tests selected</p>
                  <p className="text-xs text-gray-300 mt-1">Click tests from the catalog</p>
                </div>
              ) : (
                <div className="space-y-2 mb-4">
                  {selectedTests.map((t) => (
                    <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{t.name}</p>
                        {t.category && (
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                            CAT_COLOR[t.category] || "bg-gray-100 text-gray-600"
                          }`}>{t.category}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="text-sm font-semibold text-gray-700">₹{t.price || 0}</span>
                        <button type="button" onClick={() => removeTest(t.id)}
                          className="text-red-400 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedTests.length > 0 && (
                <div className="border-t pt-3 flex justify-between font-bold text-gray-900 mb-4">
                  <span>Total ({selectedTests.length} tests)</span>
                  <span>₹{totalPrice}</span>
                </div>
              )}

              <button type="submit" disabled={submitting || selectedTests.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors">
                {submitting && <Loader2 size={14} className="animate-spin" />}
                {submitting ? "Creating..." : "Create Lab Order"}
              </button>

              <Link href="/dashboard/laboratory"
                className="block text-center text-sm text-gray-500 hover:text-gray-700 mt-3">
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}