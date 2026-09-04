"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { appointmentAPI, doctorAPI, patientAPI } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function NewAppointmentPage() {
  const router = useRouter();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [form, setForm] = useState({
    patient_id: "", doctor_id: "", appointment_date: "", appointment_time: "", reason: "",
  });

  useEffect(() => {
    Promise.all([doctorAPI.list({ available_only: true }), patientAPI.list({ limit: 100, skip: 0  })])
      .then(([d, p]) => { setDoctors(d.data); setPatients(p.data); })
      .catch(() => toast.error("Failed to load data"));
  }, []);

  useEffect(() => {
    if (form.doctor_id && form.appointment_date) {
      setSlotsLoading(true);
      appointmentAPI.slots(Number(form.doctor_id), form.appointment_date)
        .then((res) => setSlots(res.data.slots))
        .catch(() => toast.error("Failed to load slots"))
        .finally(() => setSlotsLoading(false));
    }
  }, [form.doctor_id, form.appointment_date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id || !form.doctor_id || !form.appointment_date || !form.appointment_time) {
      toast.error("Please fill all required fields");
      return;
    }
    setLoading(true);
    try {
      await appointmentAPI.create({
        patient_id: Number(form.patient_id),
        doctor_id: Number(form.doctor_id),
        appointment_date: form.appointment_date,
        appointment_time: form.appointment_time,
        reason: form.reason || undefined,
      });
      toast.success("Appointment booked successfully!");
      router.push("/dashboard/appointments");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to book appointment");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/appointments" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Appointment</h1>
          <p className="text-gray-500 text-sm">Book a patient appointment</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        {/* Patient */}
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

        {/* Doctor */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Doctor *</label>
          <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value, appointment_time: "" })}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                Dr. {d.first_name} {d.last_name} — {d.profile?.specialization || "General"}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
          <input type="date" value={form.appointment_date}
            min={new Date().toISOString().split("T")[0]}
            onChange={(e) => setForm({ ...form, appointment_date: e.target.value, appointment_time: "" })}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        {/* Time Slots */}
        {form.doctor_id && form.appointment_date && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Time Slot *</label>
            {slotsLoading ? (
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Loader2 size={14} className="animate-spin" /> Loading slots...
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button key={slot.time} type="button"
                    disabled={!slot.available}
                    onClick={() => setForm({ ...form, appointment_time: slot.time })}
                    className={`px-3 py-2 text-sm rounded-lg border transition-colors font-medium ${
                      form.appointment_time === slot.time
                        ? "bg-blue-600 text-white border-blue-600"
                        : slot.available
                        ? "bg-white hover:bg-blue-50 border-gray-200 text-gray-700"
                        : "bg-gray-100 text-gray-300 border-gray-100 cursor-not-allowed"
                    }`}>
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Reason (Optional)</label>
          <textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
            rows={3} placeholder="Brief reason for visit..."
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
            {loading && <Loader2 size={14} className="animate-spin" />}
            Book Appointment
          </button>
          <Link href="/dashboard/appointments"
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
