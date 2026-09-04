"use client";
import { useEffect, useState } from "react";
import { doctorAPI } from "@/lib/api";
import { Search, ToggleLeft, ToggleRight } from "lucide-react";
import toast from "react-hot-toast";

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await doctorAPI.list();
      setDoctors(res.data);
    } catch { toast.error("Failed to load doctors"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDoctors(); }, []);

  const toggleAvailability = async (id: number) => {
    try {
      await doctorAPI.toggleAvailability(id);
      toast.success("Availability updated");
      fetchDoctors();
    } catch { toast.error("Failed to update"); }
  };

  const filtered = doctors.filter((d) =>
    `${d.first_name} ${d.last_name} ${d.profile?.specialization}`.toLowerCase().includes(search.toLowerCase())
  );

  const SPEC_COLORS = ["bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700", "bg-green-100 text-green-700",
    "bg-pink-100 text-pink-700", "bg-orange-100 text-orange-700"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Doctors</h1>
          <p className="text-gray-500 text-sm">Manage doctor profiles and availability</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search doctors..."
          className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d: any, idx: number) => (
            <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold ${
                    ["bg-blue-100 text-blue-700","bg-purple-100 text-purple-700","bg-green-100 text-green-700",
                     "bg-pink-100 text-pink-700","bg-orange-100 text-orange-700"][idx % 5]
                  }`}>
                    {d.first_name[0]}{d.last_name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Dr. {d.first_name} {d.last_name}</p>
                    <p className="text-xs text-gray-400">{d.email}</p>
                  </div>
                </div>
                <button onClick={() => toggleAvailability(d.id)} title="Toggle availability">
                  {d.profile?.is_available
                    ? <ToggleRight size={24} className="text-green-500" />
                    : <ToggleLeft size={24} className="text-gray-400" />}
                </button>
              </div>

              {d.profile && (
                <div className="space-y-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${SPEC_COLORS[idx % 5]}`}>
                    {d.profile.specialization}
                  </span>
                  <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
                    <span>{d.profile.qualification || "—"}</span>
                    <span>{d.profile.experience_years} yrs exp.</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Consultation Fee</span>
                    <span className="font-semibold text-gray-800">₹{d.profile.consultation_fee}</span>
                  </div>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  d.profile?.is_available ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                }`}>
                  {d.profile?.is_available ? "Available" : "Unavailable"}
                </span>
                <span className="text-xs text-gray-400">{d.phone}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
