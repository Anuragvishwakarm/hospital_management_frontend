"use client";
import { useEffect, useState } from "react";
import { bedAPI, patientAPI, doctorAPI } from "@/lib/api";
import { statusColor, formatDateTime, formatCurrency } from "@/lib/utils";
import {
  Plus, BedDouble, LogOut, X, Loader2, Building2, Search, Camera, Image as ImageIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import PhotoGalleryUpload from "@/components/PhotoGalleryUpload";

// ── Modal types ───────────────────────────────────────────────────────────────
type ModalType = "ward" | "bed" | "admit" | "photos" | null;

export default function BedsPage() {
  const [wards, setWards]         = useState<any[]>([]);
  const [occupancy, setOccupancy] = useState<any>(null);
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [tab, setTab]             = useState<"wards" | "admissions">("wards");
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState<ModalType>(null);
  const [submitting, setSubmitting] = useState(false);

  // Ward selected for photo management
  const [photoWard, setPhotoWard] = useState<any>(null);

  // Patients + Doctors for admit form
  const [patients, setPatients]   = useState<any[]>([]);
  const [doctors, setDoctors]     = useState<any[]>([]);
  const [availBeds, setAvailBeds] = useState<any[]>([]);

  // Forms
  const [wardForm, setWardForm]   = useState({ name: "", ward_type: "General", floor: 1 });
  const [bedForm, setBedForm]     = useState({ ward_id: "", bed_number: "" });
  const [admitForm, setAdmitForm] = useState({
    patient_id: "", bed_id: "", doctor_id: "", admission_reason: "", daily_charge: 0,
  });

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [w, o, a] = await Promise.all([
        bedAPI.wards(), bedAPI.occupancy(), bedAPI.admissions({ active_only: true }),
      ]);
      setWards(w.data);
      setOccupancy(o.data);
      setAdmissions(a.data);
    } catch { toast.error("Failed to load bed data"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  // Load patients + doctors + available beds when admit modal opens
  useEffect(() => {
    if (modal === "admit") {
      Promise.all([
        patientAPI.list({ limit: 100 }),
        doctorAPI.list({ available_only: false }),
        bedAPI.beds({ status: "available" }),
      ]).then(([p, d, b]) => {
        setPatients(p.data);
        setDoctors(d.data);
        setAvailBeds(b.data);
      }).catch(() => toast.error("Failed to load form data"));
    }
  }, [modal]);

  // ── Ward Create ───────────────────────────────────────────────────────────
  const handleCreateWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardForm.name) { toast.error("Ward name required"); return; }
    setSubmitting(true);
    try {
      await bedAPI.createWard(wardForm);
      toast.success("Ward created!");
      setModal(null);
      setWardForm({ name: "", ward_type: "General", floor: 1 });
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create ward");
    } finally { setSubmitting(false); }
  };

  // ── Bed Create ────────────────────────────────────────────────────────────
  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedForm.ward_id || !bedForm.bed_number) { toast.error("Fill all fields"); return; }
    setSubmitting(true);
    try {
      await bedAPI.createBed({ ward_id: Number(bedForm.ward_id), bed_number: bedForm.bed_number });
      toast.success("Bed added!");
      setModal(null);
      setBedForm({ ward_id: "", bed_number: "" });
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to add bed");
    } finally { setSubmitting(false); }
  };

  // ── Admit Patient ─────────────────────────────────────────────────────────
  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitForm.patient_id || !admitForm.bed_id) { toast.error("Patient and bed are required"); return; }
    setSubmitting(true);
    try {
      await bedAPI.admit({
        patient_id:       Number(admitForm.patient_id),
        bed_id:           Number(admitForm.bed_id),
        doctor_id:        admitForm.doctor_id ? Number(admitForm.doctor_id) : undefined,
        admission_reason: admitForm.admission_reason || undefined,
        daily_charge:     admitForm.daily_charge || 0,
      });
      toast.success("Patient admitted!");
      setModal(null);
      setAdmitForm({ patient_id: "", bed_id: "", doctor_id: "", admission_reason: "", daily_charge: 0 });
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to admit patient");
    } finally { setSubmitting(false); }
  };

  // ── Discharge ─────────────────────────────────────────────────────────────
  const handleDischarge = async (id: number, patientName: string) => {
    const notes = prompt(`Discharge notes for ${patientName} (optional):`);
    if (notes === null) return; // cancelled
    try {
      await bedAPI.discharge(id, { discharge_notes: notes || "" });
      toast.success("Patient discharged!");
      fetchAll();
    } catch { toast.error("Failed to discharge"); }
  };

  // ── Open photo management modal for a specific ward ───────────────────────
  const openPhotoModal = (ward: any) => {
    setPhotoWard(ward);
    setModal("photos");
  };

  // ── Bed status color ──────────────────────────────────────────────────────
  const BED_COLOR: Record<string, string> = {
    available:   "bg-green-100 text-green-700 border-green-200",
    occupied:    "bg-red-100 text-red-700 border-red-200",
    maintenance: "bg-yellow-100 text-yellow-700 border-yellow-200",
    reserved:    "bg-blue-100 text-blue-700 border-blue-200",
  };

  const closeModal = () => {
    setModal(null);
    setPhotoWard(null);
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Beds & Wards</h1>
          <p className="text-gray-500 text-sm">Ward occupancy, patient admissions, and photo galleries</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setModal("ward")}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <Building2 size={15} /> Add Ward
          </button>
          <button onClick={() => setModal("bed")}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <BedDouble size={15} /> Add Bed
          </button>
          <button onClick={() => setModal("admit")}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={15} /> Admit Patient
          </button>
        </div>
      </div>

      {/* ── Occupancy Summary ─────────────────────────────────────────────── */}
      {occupancy && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Beds",  value: occupancy.total,    color: "bg-blue-500" },
            { label: "Occupied",    value: occupancy.occupied,  color: "bg-red-500" },
            { label: "Available",   value: occupancy.available, color: "bg-green-500" },
            { label: "Occupancy %", value: `${occupancy.occupancy_percent}%`, color: "bg-purple-500" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                <BedDouble size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────────────────────── */}
      <div className="flex gap-2 border-b border-gray-200">
        {(["wards", "admissions"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize ${
              tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}>
            {t} {t === "admissions" && `(${admissions.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
        </div>
      ) : tab === "wards" ? (
        /* ── Wards Grid ────────────────────────────────────────────────── */
        <>
          {wards.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
              <Building2 size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No wards yet</p>
              <p className="text-gray-400 text-sm mt-1">Click "Add Ward" to create your first ward</p>
              <button onClick={() => setModal("ward")}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                Add Ward
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {wards.map((ward: any) => (
                <div key={ward.id} className="bg-white rounded-xl border border-gray-200 p-5">
                  {/* Ward Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-800">{ward.name}</h3>
                      <p className="text-xs text-gray-400">{ward.ward_type} • Floor {ward.floor}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-800">{ward.occupied}/{ward.total_beds}</p>
                      <p className="text-xs text-gray-400">occupied</p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                    <div className={`h-2 rounded-full transition-all ${
                      ward.total_beds > 0 && (ward.occupied / ward.total_beds) > 0.8
                        ? "bg-red-500" : "bg-blue-500"
                    }`}
                      style={{ width: `${ward.total_beds ? (ward.occupied / ward.total_beds) * 100 : 0}%` }} />
                  </div>

                  {/* Bed Grid */}
                  {ward.beds.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-3">No beds — click "Add Bed" to add</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {ward.beds.map((bed: any) => (
                        <div key={bed.id}
                          className={`w-12 h-10 rounded-lg border text-xs flex items-center justify-center font-semibold ${
                            BED_COLOR[bed.status] || "bg-gray-100 text-gray-500 border-gray-200"
                          }`}
                          title={`Bed ${bed.bed_number} — ${bed.status}`}>
                          {bed.bed_number}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Legend */}
                  <div className="flex items-center gap-3 mt-3 flex-wrap">
                    {[
                      { color: "bg-green-100 border-green-200", label: "Available" },
                      { color: "bg-red-100 border-red-200",   label: "Occupied" },
                      { color: "bg-yellow-100 border-yellow-200", label: "Maintenance" },
                    ].map((l) => (
                      <div key={l.label} className="flex items-center gap-1">
                        <div className={`w-3 h-3 rounded border ${l.color}`} />
                        <span className="text-xs text-gray-400">{l.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* ─── Manage Photos Button ─── */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => openPhotoModal(ward)}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 border border-purple-100 transition"
                    >
                      <Camera size={14} />
                      Manage ward photos
                      <span className="text-xs bg-purple-100 px-1.5 py-0.5 rounded-full">
                        For public website
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* ── Admissions Table ──────────────────────────────────────────── */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {admissions.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">No active admissions</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Patient", "Ward / Bed", "Doctor", "Admitted On", "Daily Charge", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {admissions.map((a: any) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{a.patient_name}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {a.ward_name} /{" "}
                      <span className="font-semibold text-gray-800">{a.bed_number}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {a.doctor_id ? `Dr. #${a.doctor_id}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{formatDateTime(a.admitted_at)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {a.daily_charge > 0 ? `₹${a.daily_charge}/day` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDischarge(a.id, a.patient_name)}
                        className="flex items-center gap-1.5 text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-100 font-medium border border-red-100">
                        <LogOut size={12} /> Discharge
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════════════════════ */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div
            className={`bg-white rounded-2xl shadow-2xl w-full my-8 ${
              modal === "photos" ? "max-w-3xl" : "max-w-md"
            }`}
          >

            {/* ── Add Ward Modal ──────────────────────────────────────── */}
            {modal === "ward" && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">Add New Ward</h2>
                  <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleCreateWard} className="px-6 py-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ward Name *</label>
                    <input value={wardForm.name} onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                      placeholder="e.g. General Ward, ICU, NICU"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ward Type</label>
                    <select value={wardForm.ward_type} onChange={(e) => setWardForm({ ...wardForm, ward_type: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {["General","Private","Semi-Private","ICU","NICU","Emergency","Maternity","Pediatric"].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Floor</label>
                    <input type="number" min={1} value={wardForm.floor}
                      onChange={(e) => setWardForm({ ...wardForm, floor: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button type="submit" disabled={submitting}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                      {submitting && <Loader2 size={14} className="animate-spin" />}
                      Create Ward
                    </button>
                    <button type="button" onClick={closeModal}
                      className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ── Add Bed Modal ───────────────────────────────────────── */}
            {modal === "bed" && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">Add New Bed</h2>
                  <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleCreateBed} className="px-6 py-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ward *</label>
                    <select value={bedForm.ward_id} onChange={(e) => setBedForm({ ...bedForm, ward_id: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Select Ward</option>
                      {wards.map((w: any) => (
                        <option key={w.id} value={w.id}>{w.name} (Floor {w.floor})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bed Number *</label>
                    <input value={bedForm.bed_number} onChange={(e) => setBedForm({ ...bedForm, bed_number: e.target.value })}
                      placeholder="e.g. B-01, ICU-3, 101"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  {bedForm.ward_id && (
                    <p className="text-xs text-gray-400">
                      Existing beds in this ward:{" "}
                      {wards.find((w:any) => w.id === Number(bedForm.ward_id))?.beds.map((b:any) => b.bed_number).join(", ") || "None"}
                    </p>
                  )}
                  <div className="flex gap-3 pt-1">
                    <button type="submit" disabled={submitting}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                      {submitting && <Loader2 size={14} className="animate-spin" />}
                      Add Bed
                    </button>
                    <button type="button" onClick={closeModal}
                      className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ── Admit Patient Modal ─────────────────────────────────── */}
            {modal === "admit" && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">Admit Patient</h2>
                  <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleAdmit} className="px-6 py-5 space-y-4">
                  {/* Patient */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                    <select value={admitForm.patient_id}
                      onChange={(e) => setAdmitForm({ ...admitForm, patient_id: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Select patient</option>
                      {patients.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.first_name} {p.last_name} — {p.phone}</option>
                      ))}
                    </select>
                  </div>

                  {/* Available Bed */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Available Bed * <span className="text-green-600 text-xs">({availBeds.length} available)</span>
                    </label>
                    {availBeds.length === 0 ? (
                      <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-600">
                        No beds available. Add beds first.
                      </div>
                    ) : (
                      <select value={admitForm.bed_id}
                        onChange={(e) => setAdmitForm({ ...admitForm, bed_id: e.target.value })}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="">Select bed</option>
                        {availBeds.map((b: any) => (
                          <option key={b.id} value={b.id}>
                            Bed {b.bed_number} — Ward #{b.ward_id}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Doctor (optional) */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Attending Doctor (Optional)</label>
                    <select value={admitForm.doctor_id}
                      onChange={(e) => setAdmitForm({ ...admitForm, doctor_id: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">No doctor assigned</option>
                      {doctors.map((d: any) => (
                        <option key={d.id} value={d.id}>
                          Dr. {d.first_name} {d.last_name} — {d.profile?.specialization || "General"}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Admission Reason */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Admission Reason</label>
                    <textarea value={admitForm.admission_reason}
                      onChange={(e) => setAdmitForm({ ...admitForm, admission_reason: e.target.value })}
                      rows={2} placeholder="Reason for admission..."
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>

                  {/* Daily Charge */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Daily Charge (₹)</label>
                    <input type="number" min={0} value={admitForm.daily_charge}
                      onChange={(e) => setAdmitForm({ ...admitForm, daily_charge: Number(e.target.value) })}
                      placeholder="0"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button type="submit" disabled={submitting || availBeds.length === 0}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                      {submitting && <Loader2 size={14} className="animate-spin" />}
                      Admit Patient
                    </button>
                    <button type="button" onClick={closeModal}
                      className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ── Ward Photos Modal ───────────────────────────────────── */}
            {modal === "photos" && photoWard && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl z-10">
                  <div>
                    <div className="flex items-center gap-2">
                      <ImageIcon size={18} className="text-purple-600" />
                      <h2 className="text-lg font-semibold text-gray-900">
                        {photoWard.name} — Photos
                      </h2>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {photoWard.ward_type} · Floor {photoWard.floor} · shown publicly on the website's /rooms page
                    </p>
                  </div>
                  <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                    <X size={18} />
                  </button>
                </div>

                <div className="px-6 py-5">
                  <PhotoGalleryUpload
                    kind="ward"
                    entityId={photoWard.id}
                    title="Ward gallery"
                    description="Upload up to 5 photos of this ward — interior shots, bed layout, medical equipment. These appear on the public website's /rooms page so patients can preview the ward before admission."
                  />

                  <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                    <button
                      onClick={closeModal}
                      className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      )}
    </div>
  );
}