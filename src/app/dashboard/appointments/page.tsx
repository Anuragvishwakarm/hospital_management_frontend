"use client";
import { useEffect, useState } from "react";
import { appointmentAPI } from "@/lib/api";
import { statusColor, formatDate } from "@/lib/utils";
import { Plus, Search, CheckCircle, XCircle, Calendar } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const STATUS_TABS = ["all", "scheduled", "confirmed", "in_progress", "completed", "cancelled"];

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchApts = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (tab !== "all") params.status = tab;
      const res = await appointmentAPI.list(params);
      setAppointments(res.data);
    } catch { toast.error("Failed to load appointments"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchApts(); }, [tab]);

  const handleComplete = async (id: number) => {
    try { await appointmentAPI.complete(id); toast.success("Marked as completed"); fetchApts(); }
    catch { toast.error("Failed to complete"); }
  };

  const handleCancel = async (id: number) => {
    if (!confirm("Cancel this appointment?")) return;
    try { await appointmentAPI.cancel(id); toast.success("Appointment cancelled"); fetchApts(); }
    catch { toast.error("Failed to cancel"); }
  };

  const filtered = appointments.filter((a) =>
    `${a.patient_name} ${a.doctor_name}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-500 text-sm">Manage patient appointments</p>
        </div>
        <Link href="/dashboard/appointments/new"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> New Appointment
        </Link>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient or doctor..."
          className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No appointments found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["Token", "Patient", "Doctor", "Date & Time", "Reason", "Status", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((a: any) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full text-xs font-bold flex items-center justify-center">
                      #{a.token_number}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">{a.patient_name}</td>
                  <td className="px-4 py-3 text-gray-600">{a.doctor_name}</td>
                  <td className="px-4 py-3 text-gray-600">
                    <div>{formatDate(a.appointment_date)}</div>
                    <div className="text-xs text-gray-400">{a.appointment_time}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{a.reason || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${statusColor(a.status)}`}>
                      {a.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {["scheduled", "confirmed", "in_progress"].includes(a.status) && (
                        <>
                          <button onClick={() => handleComplete(a.id)}
                            className="p-1.5 bg-green-100 text-green-600 rounded-lg hover:bg-green-200" title="Complete">
                            <CheckCircle size={14} />
                          </button>
                          <button onClick={() => handleCancel(a.id)}
                            className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200" title="Cancel">
                            <XCircle size={14} />
                          </button>
                        </>
                      )}
                      <Link href={`/dashboard/appointments/${a.id}`}
                        className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200" title="View">
                        <Calendar size={14} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
