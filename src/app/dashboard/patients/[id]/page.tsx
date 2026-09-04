"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { patientAPI, appointmentAPI, billingAPI } from "@/lib/api";
import { formatDate, formatCurrency, statusColor } from "@/lib/utils";
import {
  ArrowLeft, User, Phone, Mail, MapPin, Heart,
  Calendar, Receipt, Edit2, Save, X, Loader2,
  AlertCircle, Droplets, Clock,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const TABS = ["Overview", "Appointments", "Bills"];

export default function PatientDetailPage() {
  const params    = useParams();
  const patientId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router    = useRouter();

  const [patient, setPatient]       = useState<any>(null);
  const [appointments, setApts]     = useState<any[]>([]);
  const [bills, setBills]           = useState<any[]>([]);
  const [tab, setTab]               = useState("Overview");
  const [loading, setLoading]       = useState(true);
  const [editing, setEditing]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [editForm, setEditForm]     = useState<any>({});

  const fetchPatient = async () => {
    if (!patientId || isNaN(patientId)) {
      toast.error("Invalid patient ID");
      router.push("/dashboard/patients");
      return;
    }
    setLoading(true);
    try {
      const res = await patientAPI.get(patientId);
      setPatient(res.data);
      setEditForm({
        dob:                     res.data.profile?.dob || "",
        gender:                  res.data.profile?.gender || "",
        blood_group:             res.data.profile?.blood_group || "",
        address:                 res.data.profile?.address || "",
        city:                    res.data.profile?.city || "",
        state:                   res.data.profile?.state || "",
        pincode:                 res.data.profile?.pincode || "",
        emergency_contact_name:  res.data.profile?.emergency_contact_name || "",
        emergency_contact_phone: res.data.profile?.emergency_contact_phone || "",
        allergies:               res.data.profile?.allergies || "",
        existing_conditions:     res.data.profile?.existing_conditions || "",
      });
    } catch {
      toast.error("Patient not found");
      router.push("/dashboard/patients");
    } finally { setLoading(false); }
  };

  const fetchApts = async () => {
    try {
      const res = await appointmentAPI.list({ patient_id: patientId, limit: 20 });
      setApts(res.data);
    } catch {}
  };

  const fetchBills = async () => {
    try {
      const res = await billingAPI.list({ patient_id: patientId, limit: 20 });
      setBills(res.data);
    } catch {}
  };

  useEffect(() => {
    if (patientId && !isNaN(patientId)) {
      fetchPatient();
      fetchApts();
      fetchBills();
    }
  }, [patientId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await patientAPI.updateProfile(patientId, editForm);
      toast.success("Profile updated!");
      setEditing(false);
      fetchPatient();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Update failed");
    } finally { setSaving(false); }
  };

  const set = (k: string, v: string) => setEditForm((f: any) => ({ ...f, [k]: v }));

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!patient) return null;

  const p       = patient.profile;
  const initials = `${patient.first_name[0]}${patient.last_name[0]}`;

  const BLOOD_COLOR: Record<string, string> = {
    "A+": "bg-red-100 text-red-700", "A-": "bg-red-100 text-red-700",
    "B+": "bg-blue-100 text-blue-700", "B-": "bg-blue-100 text-blue-700",
    "O+": "bg-green-100 text-green-700", "O-": "bg-green-100 text-green-700",
    "AB+": "bg-purple-100 text-purple-700", "AB-": "bg-purple-100 text-purple-700",
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/patients" className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Patient Profile</h1>
            <p className="text-gray-500 text-sm">Full medical record</p>
          </div>
        </div>
        <Link href={`/dashboard/appointments/new?patient_id=${patientId}`}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Calendar size={15} /> Book Appointment
        </Link>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-blue-500 to-indigo-600" />
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-8 mb-4">
            <div className="w-16 h-16 rounded-2xl border-4 border-white bg-white shadow flex items-center justify-center">
              <span className="text-xl font-bold text-gray-700">{initials}</span>
            </div>
            <div className="flex items-center gap-2 mt-8">
              {p?.blood_group && (
                <span className={`text-sm px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
                  BLOOD_COLOR[p.blood_group] || "bg-gray-100 text-gray-600"
                }`}>
                  <Droplets size={13} /> {p.blood_group}
                </span>
              )}
              {p?.uhid && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1.5 rounded-lg font-mono font-medium">
                  {p.uhid}
                </span>
              )}
              {!editing ? (
                <button onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100">
                  <Edit2 size={14} /> Edit
                </button>
              ) : (
                <>
                  <button onClick={handleSave} disabled={saving}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60">
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save
                  </button>
                  <button onClick={() => setEditing(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200">
                    <X size={14} /> Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Name */}
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">{patient.first_name} {patient.last_name}</h2>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
              {p?.gender && <span className="capitalize">{p.gender}</span>}
              {p?.dob && <span>{formatDate(p.dob)}</span>}
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
              <Phone size={15} className="text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Phone</p>
                <p className="text-sm font-medium text-gray-700">{patient.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
              <Mail size={15} className="text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-700 truncate">{patient.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
              <MapPin size={15} className="text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">City</p>
                <p className="text-sm font-medium text-gray-700">{p?.city || "—"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t}
            {t === "Appointments" && appointments.length > 0 && (
              <span className="ml-1.5 bg-blue-100 text-blue-600 text-xs px-1.5 py-0.5 rounded-full">
                {appointments.length}
              </span>
            )}
            {t === "Bills" && bills.length > 0 && (
              <span className="ml-1.5 bg-green-100 text-green-600 text-xs px-1.5 py-0.5 rounded-full">
                {bills.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ─────────────────────────────────────────────────── */}
      {tab === "Overview" && (
        <div className="space-y-5">
          {!editing ? (
            <>
              {/* Medical Info */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Heart size={16} className="text-red-400" /> Medical Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    { label: "Blood Group",  value: p?.blood_group || "—" },
                    { label: "Gender",       value: p?.gender || "—" },
                    { label: "Date of Birth",value: p?.dob ? formatDate(p.dob) : "—" },
                    { label: "UHID",         value: p?.uhid || "—" },
                  ].map((f) => (
                    <div key={f.label} className="p-3 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-400 mb-0.5">{f.label}</p>
                      <p className="font-medium text-gray-800 capitalize">{f.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Allergies & Conditions */}
              {(p?.allergies || p?.existing_conditions) && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
                  <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                    <AlertCircle size={16} /> Clinical Alerts
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {p?.allergies && (
                      <div>
                        <p className="text-xs text-orange-600 font-medium mb-1">Allergies</p>
                        <p className="text-sm text-orange-800">{p.allergies}</p>
                      </div>
                    )}
                    {p?.existing_conditions && (
                      <div>
                        <p className="text-xs text-orange-600 font-medium mb-1">Existing Conditions</p>
                        <p className="text-sm text-orange-800">{p.existing_conditions}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Address */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <MapPin size={16} className="text-gray-400" /> Address
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    { label: "Address", value: p?.address || "—" },
                    { label: "City",    value: p?.city    || "—" },
                    { label: "State",   value: p?.state   || "—" },
                    { label: "Pincode", value: p?.pincode || "—" },
                  ].map((f) => (
                    <div key={f.label}>
                      <p className="text-xs text-gray-400 mb-0.5">{f.label}</p>
                      <p className="font-medium text-gray-700">{f.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Emergency Contact */}
              {(p?.emergency_contact_name || p?.emergency_contact_phone) && (
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <Phone size={16} className="text-gray-400" /> Emergency Contact
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">Name</p>
                      <p className="font-medium text-gray-700">{p?.emergency_contact_name || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">Phone</p>
                      <p className="font-medium text-gray-700">{p?.emergency_contact_phone || "—"}</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Edit Form */
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
              <h3 className="font-semibold text-gray-800">Edit Medical Profile</h3>

              <div className="grid grid-cols-2 gap-4">
                {/* DOB */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Date of Birth</label>
                  <input type="date" value={editForm.dob} onChange={(e) => set("dob", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {/* Gender */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Gender</label>
                  <select value={editForm.gender} onChange={(e) => set("gender", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select</option>
                    {["male","female","other"].map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                {/* Blood Group */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Blood Group</label>
                  <select value={editForm.blood_group} onChange={(e) => set("blood_group", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select</option>
                    {["A+","A-","B+","B-","O+","O-","AB+","AB-"].map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                {/* City */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">City</label>
                  <input value={editForm.city} onChange={(e) => set("city", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {/* Address */}
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Address</label>
                  <input value={editForm.address} onChange={(e) => set("address", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {/* State + Pincode */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">State</label>
                  <input value={editForm.state} onChange={(e) => set("state", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Pincode</label>
                  <input value={editForm.pincode} onChange={(e) => set("pincode", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {/* Emergency Contact */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Emergency Contact Name</label>
                  <input value={editForm.emergency_contact_name} onChange={(e) => set("emergency_contact_name", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Emergency Contact Phone</label>
                  <input value={editForm.emergency_contact_phone} onChange={(e) => set("emergency_contact_phone", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {/* Allergies */}
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Allergies</label>
                  <textarea value={editForm.allergies} onChange={(e) => set("allergies", e.target.value)}
                    rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
                {/* Existing Conditions */}
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Existing Conditions</label>
                  <textarea value={editForm.existing_conditions} onChange={(e) => set("existing_conditions", e.target.value)}
                    rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Save Changes
                </button>
                <button onClick={() => setEditing(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Appointments Tab ─────────────────────────────────────────────── */}
      {tab === "Appointments" && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">Appointments ({appointments.length})</h3>
            <Link href={`/dashboard/appointments/new`}
              className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 font-medium">
              + New
            </Link>
          </div>
          {appointments.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">No appointments found</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Token", "Doctor", "Date", "Time", "Status", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {appointments.map((apt: any) => (
                  <tr key={apt.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="w-7 h-7 bg-blue-100 text-blue-700 rounded-full text-xs font-bold flex items-center justify-center">
                        #{apt.token_number}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">{apt.doctor_name}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(apt.appointment_date)}</td>
                    <td className="px-4 py-3 text-gray-500">{apt.appointment_time}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${statusColor(apt.status)}`}>
                        {apt.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/appointments/${apt.id}`}
                        className="text-xs text-blue-600 hover:underline font-medium">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Bills Tab ─────────────────────────────────────────────────────── */}
      {tab === "Bills" && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">Bills ({bills.length})</h3>
            <Link href="/dashboard/billing/new"
              className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 font-medium">
              + New Bill
            </Link>
          </div>
          {bills.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">No bills found</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Bill No", "Total", "Paid", "Due", "Status", "Date", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {bills.map((b: any) => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{b.bill_number}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{formatCurrency(b.total_amount)}</td>
                    <td className="px-4 py-3 text-green-600">{formatCurrency(Number(b.total_amount) - Number(b.due_amount))}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{formatCurrency(b.due_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(b.status)}`}>{b.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(b.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/billing/${b.id}`}
                        className="text-xs text-blue-600 hover:underline font-medium">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}