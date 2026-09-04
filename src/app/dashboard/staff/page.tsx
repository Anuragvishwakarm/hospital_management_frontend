"use client";
import { useEffect, useState } from "react";
import { adminAPI } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { UserPlus, Check, X, RefreshCw, UserMinus, Search, Loader2, Eye } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

type Staff = {
  id: number; first_name: string; last_name: string;
  email: string; phone: string; role: string;
  is_active: boolean; created_at: string;
};

const INITIAL_FORM = {
  first_name: "", last_name: "", email: "", phone: "",
  password: "Hospitana@123", role: "receptionist",
  specialization: "", qualification: "", experience_years: 0, consultation_fee: 0,
};

export default function StaffPage() {
  const [staff, setStaff]       = useState<Staff[]>([]);
  const [pending, setPending]   = useState<Staff[]>([]);
  const [tab, setTab]           = useState<"active" | "pending">("active");
  const [search, setSearch]     = useState("");
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]         = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([adminAPI.listStaff({ active: true }), adminAPI.pendingStaff()]);
      setStaff(s.data);
      setPending(p.data);
    } catch { toast.error("Failed to load staff"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.email || !form.phone) {
      toast.error("Fill all required fields"); return;
    }
    setSubmitting(true);
    try {
      const payload: any = {
        first_name: form.first_name,
        last_name:  form.last_name,
        email:      form.email,
        phone:      form.phone,
        password:   form.password,
        role:       form.role,
      };
      // Doctor profile
      if (form.role === "doctor") {
        payload.doctor_profile = {
          specialization:   form.specialization || "General Medicine",
          qualification:    form.qualification  || undefined,
          experience_years: form.experience_years,
          consultation_fee: form.consultation_fee,
        };
      }
      await adminAPI.createStaff(payload);
      toast.success(`${form.role} account created!`);
      setShowModal(false);
      setForm(INITIAL_FORM);
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create staff");
    } finally { setSubmitting(false); }
  };

  const approve     = async (id: number) => { try { await adminAPI.approveStaff(id);  toast.success("Approved!"); fetchAll(); } catch { toast.error("Failed"); } };
  const reject      = async (id: number) => { if (!confirm("Reject?")) return; try { await adminAPI.rejectStaff(id);  toast.success("Rejected");  fetchAll(); } catch { toast.error("Failed"); } };
  const deactivate  = async (id: number) => { if (!confirm("Deactivate?")) return; try { await adminAPI.deactivate(id);  toast.success("Deactivated"); fetchAll(); } catch { toast.error("Failed"); } };
  const resetPwd    = async (id: number) => { try { const r = await adminAPI.resetPassword(id); toast.success(r.data.message); } catch { toast.error("Failed"); } };

  const filtered = (tab === "active" ? staff : pending).filter(
    (s) => `${s.first_name} ${s.last_name} ${s.email} ${s.role}`.toLowerCase().includes(search.toLowerCase())
  );

  const ROLE_COLOR: Record<string, string> = {
    admin:        "bg-purple-100 text-purple-700",
    doctor:       "bg-blue-100 text-blue-700",
    receptionist: "bg-green-100 text-green-700",
    accountant:   "bg-orange-100 text-orange-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
          <p className="text-gray-500 text-sm">Manage hospital staff and approvals</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          <UserPlus size={16} /> Add Staff
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {(["active", "pending"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}>
            {t === "active" ? `Active Staff (${staff.length})` : `Pending Approval (${pending.length})`}
            {t === "pending" && pending.length > 0 && (
              <span className="ml-2 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pending.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search staff..."
          className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No staff found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["Name", "Email", "Phone", "Role", "Joined", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 text-xs font-bold">{s.first_name[0]}{s.last_name[0]}</span>
                      </div>
                      <span className="font-medium text-gray-800">{s.first_name} {s.last_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{s.email}</td>
                  <td className="px-4 py-3 text-gray-600">{s.phone}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${ROLE_COLOR[s.role] || "bg-gray-100 text-gray-600"}`}>
                      {s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(s.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {tab === "pending" ? (
                        <>
                          <button onClick={() => approve(s.id)} title="Approve"
                            className="p-1.5 bg-green-100 text-green-600 rounded-lg hover:bg-green-200">
                            <Check size={14} />
                          </button>
                          <button onClick={() => reject(s.id)} title="Reject"
                            className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200">
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <Link href={`/dashboard/staff/${s.id}`} title="View Profile"
                            className="p-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200">
                            <Eye size={14} />
                          </Link>
                          <button onClick={() => resetPwd(s.id)} title="Reset Password"
                            className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200">
                            <RefreshCw size={14} />
                          </button>
                          <button onClick={() => deactivate(s.id)} title="Deactivate"
                            className="p-1.5 bg-orange-100 text-orange-600 rounded-lg hover:bg-orange-200">
                            <UserMinus size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Add Staff Modal ─────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Add New Staff</h2>
              <button onClick={() => { setShowModal(false); setForm(INITIAL_FORM); }}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="px-6 py-5 space-y-4">
              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                <select value={form.role} onChange={(e) => set("role", e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="receptionist">Receptionist</option>
                  <option value="doctor">Doctor</option>
                  <option value="accountant">Accountant</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {/* Name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                  <input value={form.first_name} onChange={(e) => set("first_name", e.target.value)}
                    placeholder="Ramesh"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                  <input value={form.last_name} onChange={(e) => set("last_name", e.target.value)}
                    placeholder="Sharma"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              {/* Email & Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)}
                  placeholder="ramesh@saharahospital.com"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                <input value={form.phone} onChange={(e) => set("phone", e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input value={form.password} onChange={(e) => set("password", e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-xs text-gray-400 mt-1">Default: Hospitana@123</p>
              </div>

              {/* Doctor-specific fields */}
              {form.role === "doctor" && (
                <div className="border border-blue-100 bg-blue-50 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-medium text-blue-700">Doctor Profile</p>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Specialization *</label>
                    <input value={form.specialization} onChange={(e) => set("specialization", e.target.value)}
                      placeholder="General Medicine, Cardiology..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Qualification</label>
                    <input value={form.qualification} onChange={(e) => set("qualification", e.target.value)}
                      placeholder="MBBS, MD..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Experience (years)</label>
                      <input type="number" min={0} value={form.experience_years}
                        onChange={(e) => set("experience_years", Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Consultation Fee (₹)</label>
                      <input type="number" min={0} value={form.consultation_fee}
                        onChange={(e) => set("consultation_fee", Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors">
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {submitting ? "Creating..." : "Create Staff"}
                </button>
                <button type="button" onClick={() => { setShowModal(false); setForm(INITIAL_FORM); }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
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