"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { appointmentAPI } from "@/lib/api";
import { formatDate, formatDateTime, statusColor } from "@/lib/utils";
import {
  ArrowLeft, Calendar, Clock, User, Stethoscope,
  FileText, Plus, Trash2, Loader2, CheckCircle,
  XCircle, Edit2, Save, X, Printer,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const FREQUENCIES = ["1-0-0","0-1-0","0-0-1","1-0-1","1-1-0","0-1-1","1-1-1","SOS","As directed"];

export default function AppointmentDetailPage() {
  const params = useParams();
  const aptId  = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router = useRouter();

  const [apt, setApt]               = useState<any>(null);
  const [rx, setRx]                 = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [tab, setTab]               = useState<"details" | "prescription">("details");
  const [showRxForm, setShowRxForm] = useState(false);
  const [savingRx, setSavingRx]     = useState(false);
  const [completing, setCompleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Prescription form
  const [rxForm, setRxForm] = useState({
    diagnosis: "", notes: "", follow_up_date: "",
    medicines: [{ medicine_name: "", dosage: "", frequency: "1-0-1", duration: "", instructions: "" }],
  });

  const fetchApt = async () => {
    if (!aptId || isNaN(aptId)) { router.push("/dashboard/appointments"); return; }
    setLoading(true);
    try {
      const res = await appointmentAPI.get(aptId);
      setApt(res.data);
    } catch { toast.error("Appointment not found"); router.push("/dashboard/appointments"); }
    finally { setLoading(false); }
  };

  const fetchRx = async () => {
    try {
      const res = await appointmentAPI.getPrescription(aptId);
      setRx(res.data);
    } catch { setRx(null); }
  };

  useEffect(() => {
    if (aptId && !isNaN(aptId)) { fetchApt(); fetchRx(); }
  }, [aptId]);

  // ── Complete ───────────────────────────────────────────────────────────────
  const handleComplete = async () => {
    setCompleting(true);
    try {
      await appointmentAPI.complete(aptId);
      toast.success("Appointment completed!");
      fetchApt();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally { setCompleting(false); }
  };

  // ── Cancel ─────────────────────────────────────────────────────────────────
  const handleCancel = async () => {
    if (!confirm("Cancel this appointment?")) return;
    setCancelling(true);
    try {
      await appointmentAPI.cancel(aptId);
      toast.success("Appointment cancelled");
      fetchApt();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally { setCancelling(false); }
  };

  // ── Prescription ───────────────────────────────────────────────────────────
  const addMed = () => setRxForm((f) => ({
    ...f, medicines: [...f.medicines, { medicine_name: "", dosage: "", frequency: "1-0-1", duration: "", instructions: "" }]
  }));

  const removeMed = (i: number) => setRxForm((f) => ({
    ...f, medicines: f.medicines.filter((_, idx) => idx !== i)
  }));

  const updateMed = (i: number, field: string, val: string) =>
    setRxForm((f) => ({ ...f, medicines: f.medicines.map((m, idx) => idx === i ? { ...m, [field]: val } : m) }));

  const handleSaveRx = async () => {
    if (!rxForm.diagnosis) { toast.error("Enter diagnosis"); return; }
    if (rxForm.medicines.some((m) => !m.medicine_name)) { toast.error("Fill medicine names"); return; }
    setSavingRx(true);
    try {
      await appointmentAPI.addPrescription(aptId, {
        diagnosis:      rxForm.diagnosis,
        notes:          rxForm.notes || undefined,
        follow_up_date: rxForm.follow_up_date || undefined,
        medicines:      rxForm.medicines,
      });
      toast.success("Prescription saved!");
      setShowRxForm(false);
      fetchRx();
      setTab("prescription");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to save prescription");
    } finally { setSavingRx(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );
  if (!apt) return null;

  const canComplete = ["scheduled","confirmed","in_progress"].includes(apt.status);
  const canCancel   = ["scheduled","confirmed"].includes(apt.status);
  const canAddRx    = apt.status === "completed" && !rx;

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/appointments" className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointment Detail</h1>
            <p className="text-gray-500 text-sm">Token #{apt.token_number}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {rx && (
            <Link href={`/dashboard/appointments/${aptId}/print`}
              className="flex items-center gap-2 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
              <Printer size={14} /> Print Rx
            </Link>
          )}
          {canComplete && (
            <button onClick={handleComplete} disabled={completing}
              className="flex items-center gap-2 bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60">
              {completing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              Complete
            </button>
          )}
          {canCancel && (
            <button onClick={handleCancel} disabled={cancelling}
              className="flex items-center gap-2 bg-red-50 text-red-600 px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-100 border border-red-200 disabled:opacity-60">
              {cancelling ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold capitalize ${statusColor(apt.status)}`}>
        <div className="w-2 h-2 rounded-full bg-current opacity-70" />
        {apt.status.replace("_", " ")}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <User size={16} className="text-blue-500" />
            <p className="text-xs font-semibold text-gray-500 uppercase">Patient</p>
          </div>
          <p className="font-bold text-gray-900 text-lg">{apt.patient_name}</p>
          <Link href={`/dashboard/patients/${apt.patient_id}`}
            className="text-xs text-blue-600 hover:underline mt-1 block">View patient profile →</Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Stethoscope size={16} className="text-green-500" />
            <p className="text-xs font-semibold text-gray-500 uppercase">Doctor</p>
          </div>
          <p className="font-bold text-gray-900 text-lg">{apt.doctor_name}</p>
          <p className="text-xs text-gray-400 mt-1">Attending physician</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={16} className="text-purple-500" />
            <p className="text-xs font-semibold text-gray-500 uppercase">Date & Time</p>
          </div>
          <p className="font-bold text-gray-900">{formatDate(apt.appointment_date)}</p>
          <p className="text-gray-600 mt-1">{apt.appointment_time}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-orange-500" />
            <p className="text-xs font-semibold text-gray-500 uppercase">Booked On</p>
          </div>
          <p className="font-bold text-gray-900">{formatDate(apt.created_at)}</p>
          <p className="text-gray-400 text-xs mt-1">Token #{apt.token_number}</p>
        </div>
      </div>

      {/* Reason */}
      {apt.reason && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Reason for Visit</p>
          <p className="text-gray-700">{apt.reason}</p>
        </div>
      )}

      {/* Notes */}
      {apt.notes && (
        <div className="bg-blue-50 rounded-xl border border-blue-100 p-5">
          <p className="text-xs font-semibold text-blue-500 uppercase mb-2">Doctor Notes</p>
          <p className="text-blue-800">{apt.notes}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {(["details","prescription"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg capitalize transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t}
            {t === "prescription" && rx && (
              <span className="ml-1.5 bg-green-100 text-green-700 text-xs px-1.5 py-0.5 rounded-full">✓</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Details Tab ───────────────────────────────────────────────────── */}
      {tab === "details" && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Appointment Summary</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              { label: "Appointment ID", value: `#${apt.id}` },
              { label: "Token Number",   value: `#${apt.token_number}` },
              { label: "Status",         value: apt.status.replace("_"," ") },
              { label: "Date",           value: formatDate(apt.appointment_date) },
              { label: "Time",           value: apt.appointment_time },
              { label: "Patient",        value: apt.patient_name },
              { label: "Doctor",         value: apt.doctor_name },
              { label: "Created At",     value: formatDateTime(apt.created_at) },
            ].map((f) => (
              <div key={f.label} className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-400 mb-0.5">{f.label}</p>
                <p className="font-medium text-gray-800 capitalize">{f.value}</p>
              </div>
            ))}
          </div>

          {/* Add Prescription Button */}
          {canAddRx && !showRxForm && (
            <button onClick={() => setShowRxForm(true)}
              className="mt-5 flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
              <Plus size={15} /> Add Prescription
            </button>
          )}

          {apt.status === "completed" && !rx && !canAddRx && (
            <p className="mt-4 text-sm text-gray-400 italic">No prescription added.</p>
          )}
        </div>
      )}

      {/* ── Prescription Tab ──────────────────────────────────────────────── */}
      {tab === "prescription" && (
        <>
          {/* Show existing prescription */}
          {rx && !showRxForm && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                  <FileText size={16} className="text-blue-500" /> Prescription
                </h3>
                <Link href={`/dashboard/appointments/${aptId}/print`}
                  className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline font-medium">
                  <Printer size={13} /> Print
                </Link>
              </div>

              <div className="p-5 space-y-4">
                {rx.diagnosis && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Diagnosis</p>
                    <p className="text-gray-800 font-medium">{rx.diagnosis}</p>
                  </div>
                )}

                {rx.medicines?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold mb-2">Medicines</p>
                    <div className="space-y-2">
                      {rx.medicines.map((med: any, i: number) => (
                        <div key={i} className="flex items-start gap-3 p-3 bg-blue-50 rounded-xl">
                          <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                            {i + 1}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-gray-800">{med.medicine_name}</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {med.dosage && <span className="text-xs bg-white px-2 py-0.5 rounded border border-blue-100 text-blue-700">{med.dosage}</span>}
                              {med.frequency && <span className="text-xs bg-white px-2 py-0.5 rounded border border-blue-100 text-blue-700">{med.frequency}</span>}
                              {med.duration && <span className="text-xs bg-white px-2 py-0.5 rounded border border-blue-100 text-blue-700">{med.duration}</span>}
                            </div>
                            {med.instructions && <p className="text-xs text-gray-500 mt-1 italic">{med.instructions}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {rx.notes && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Notes</p>
                    <p className="text-gray-700">{rx.notes}</p>
                  </div>
                )}

                {rx.follow_up_date && (
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center gap-2">
                    <Calendar size={15} className="text-orange-500" />
                    <p className="text-sm text-orange-800 font-medium">
                      Follow-up: {formatDate(rx.follow_up_date)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* No prescription yet */}
          {!rx && !showRxForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
              <FileText size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No prescription yet</p>
              {apt.status === "completed" ? (
                <button onClick={() => setShowRxForm(true)}
                  className="mt-4 flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 mx-auto">
                  <Plus size={15} /> Add Prescription
                </button>
              ) : (
                <p className="text-gray-400 text-sm mt-2">
                  Complete the appointment first to add prescription
                </p>
              )}
            </div>
          )}

          {/* Add Prescription Form */}
          {showRxForm && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">Write Prescription</h3>
                <button onClick={() => setShowRxForm(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><X size={16} /></button>
              </div>

              <div className="p-5 space-y-5">
                {/* Diagnosis */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis *</label>
                  <input value={rxForm.diagnosis}
                    onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                    placeholder="e.g. Acute Pharyngitis, Hypertension"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>

                {/* Medicines */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Medicines</label>
                    <button onClick={addMed}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                      <Plus size={13} /> Add Medicine
                    </button>
                  </div>

                  <div className="space-y-3">
                    {rxForm.medicines.map((med, i) => (
                      <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-500">Medicine {i + 1}</span>
                          {rxForm.medicines.length > 1 && (
                            <button onClick={() => removeMed(i)} className="text-red-400 hover:text-red-600">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="col-span-2">
                            <label className="block text-xs text-gray-500 mb-1">Medicine Name *</label>
                            <input value={med.medicine_name}
                              onChange={(e) => updateMed(i, "medicine_name", e.target.value)}
                              placeholder="e.g. Paracetamol 500mg"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Dosage</label>
                            <input value={med.dosage}
                              onChange={(e) => updateMed(i, "dosage", e.target.value)}
                              placeholder="e.g. 500mg"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Frequency</label>
                            <select value={med.frequency}
                              onChange={(e) => updateMed(i, "frequency", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                              {FREQUENCIES.map((f) => <option key={f} value={f}>{f}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Duration</label>
                            <input value={med.duration}
                              onChange={(e) => updateMed(i, "duration", e.target.value)}
                              placeholder="e.g. 5 days"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Instructions</label>
                            <input value={med.instructions}
                              onChange={(e) => updateMed(i, "instructions", e.target.value)}
                              placeholder="e.g. After meals"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes + Follow-up */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Doctor Notes</label>
                    <textarea value={rxForm.notes}
                      onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
                      rows={3} placeholder="Clinical notes, advice..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Date</label>
                    <input type="date" value={rxForm.follow_up_date}
                      onChange={(e) => setRxForm({ ...rxForm, follow_up_date: e.target.value })}
                      min={new Date().toISOString().split("T")[0]}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button onClick={handleSaveRx} disabled={savingRx}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
                    {savingRx && <Loader2 size={14} className="animate-spin" />}
                    Save Prescription
                  </button>
                  <button onClick={() => setShowRxForm(false)}
                    className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}