"use client";
import { useEffect, useState } from "react";
import DoctorPhotoUpload from "@/components/DoctorPhotoUpload";
import { useParams, useRouter } from "next/navigation";
import { adminAPI, doctorAPI } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft, Mail, Phone, Shield, Calendar, Edit2,
  Save, X, Loader2, RefreshCw, UserMinus, CheckCircle,
  Stethoscope, User, Camera,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const ROLE_COLOR: Record<string, string> = {
  admin:        "bg-purple-100 text-purple-700",
  doctor:       "bg-blue-100 text-blue-700",
  receptionist: "bg-green-100 text-green-700",
  accountant:   "bg-orange-100 text-orange-700",
};

const ROLE_BG: Record<string, string> = {
  admin:        "bg-purple-500",
  doctor:       "bg-blue-500",
  receptionist: "bg-green-500",
  accountant:   "bg-orange-500",
};

// Resolve relative /uploads/... paths from backend to absolute URLs
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://localhost:8000";

function resolvePhotoUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function StaffProfilePage() {
  const { id } = useParams();
  const router  = useRouter();

  const [staff, setStaff]           = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [editing, setEditing]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [editForm, setEditForm]     = useState<any>({});
  const [editProfile, setEditProfile] = useState<any>({});

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const res   = await adminAPI.getStaff(Number(id));
      const found = res.data;
      setStaff(found);
      setEditForm({
        first_name: found.first_name,
        last_name:  found.last_name,
        phone:      found.phone,
        role:       found.role,
      });

      // If doctor, fetch doctor profile
      if (found.role === "doctor") {
        try {
          const dr = await doctorAPI.get(found.id);
          setStaff((prev: any) => ({ ...prev, doctor_profile: dr.data.profile }));
          if (dr.data.profile) {
            setEditProfile({
              specialization:   dr.data.profile.specialization   || "",
              qualification:    dr.data.profile.qualification    || "",
              experience_years: dr.data.profile.experience_years || 0,
              consultation_fee: dr.data.profile.consultation_fee || 0,
              bio:              dr.data.profile.bio              || "",
            });
          }
        } catch { /* no profile yet */ }
      }
    } catch {
      toast.error("Staff not found");
      router.push("/dashboard/staff");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchStaff(); }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminAPI.updateStaff(Number(id), editForm);

      if (staff.role === "doctor" && editProfile.specialization) {
        try {
          if (staff.doctor_profile) {
            await doctorAPI.updateProfile(Number(id), editProfile);
          } else {
            await doctorAPI.createProfile(Number(id), editProfile);
          }
        } catch { toast.error("Staff updated but doctor profile failed"); }
      }

      toast.success("Profile updated!");
      setEditing(false);
      fetchStaff();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Update failed");
    } finally { setSaving(false); }
  };

  const handleResetPwd = async () => {
    try {
      const res = await adminAPI.resetPassword(Number(id));
      toast.success(res.data.message);
    } catch { toast.error("Failed to reset password"); }
  };

  const handleDeactivate = async () => {
    if (!confirm("Deactivate this staff member?")) return;
    try {
      await adminAPI.deactivate(Number(id));
      toast.success("Staff deactivated");
      router.push("/dashboard/staff");
    } catch { toast.error("Failed"); }
  };

  // Called when DoctorPhotoUpload finishes — keep local state in sync so
  // the banner avatar refreshes without a full page reload.
  const handlePhotoChange = (newUrl: string | null) => {
    setStaff((prev: any) =>
      prev
        ? {
            ...prev,
            doctor_profile: { ...(prev.doctor_profile || {}), photo_url: newUrl },
          }
        : prev,
    );
  };

  const set     = (k: string, v: any) => setEditForm((f: any)     => ({ ...f, [k]: v }));
  const setProf = (k: string, v: any) => setEditProfile((f: any)  => ({ ...f, [k]: v }));

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!staff) return null;

  const initials = `${staff.first_name[0]}${staff.last_name[0]}`;
  const photoUrl = resolvePhotoUrl(staff.doctor_profile?.photo_url);

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard/staff" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Profile</h1>
          <p className="text-gray-500 text-sm">View and manage staff details</p>
        </div>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Banner */}
        <div className={`h-24 ${ROLE_BG[staff.role] || "bg-gray-400"}`} />

        <div className="px-6 pb-6">
          {/* Avatar + Actions */}
          <div className="flex items-end justify-between -mt-10 mb-5">
            <div className="w-20 h-20 rounded-2xl border-4 border-white bg-white shadow overflow-hidden flex items-center justify-center">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${photoUrl}?t=${Date.now()}`}
                  alt={`${staff.first_name} ${staff.last_name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-bold text-gray-700">{initials}</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-10">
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

          {/* Name + Role (view mode) */}
          {!editing ? (
            <div className="mb-5">
              <h2 className="text-xl font-bold text-gray-900">
                {staff.role === "doctor" ? "Dr. " : ""}{staff.first_name} {staff.last_name}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${ROLE_COLOR[staff.role]}`}>
                  {staff.role}
                </span>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  staff.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                }`}>
                  {staff.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          ) : (
            /* Edit mode */
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: "First Name", key: "first_name" },
                { label: "Last Name",  key: "last_name"  },
                { label: "Phone",      key: "phone"      },
              ].map((f) => (
                <div key={f.key} className={f.key === "phone" ? "col-span-2 sm:col-span-1" : ""}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{f.label}</label>
                  <input value={editForm[f.key] || ""} onChange={(e) => set(f.key, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Role</label>
                <select value={editForm.role} onChange={(e) => set("role", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="receptionist">Receptionist</option>
                  <option value="doctor">Doctor</option>
                  <option value="accountant">Accountant</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
          )}

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Mail,         label: "Email",    value: staff.email },
              { icon: Phone,        label: "Phone",    value: staff.phone },
              { icon: Shield,       label: "Role",     value: staff.role  },
              { icon: Calendar,     label: "Joined",   value: formatDate(staff.created_at) },
              { icon: CheckCircle,  label: "Status",   value: staff.is_active ? "Active" : "Inactive",
                valueClass: staff.is_active ? "text-green-600" : "text-red-600" },
              { icon: User,         label: "Staff ID", value: `#${staff.id}` },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <item.icon size={16} className="text-gray-400 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">{item.label}</p>
                  <p className={`text-sm font-medium capitalize ${(item as any).valueClass || "text-gray-700"}`}>
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════ DOCTOR PHOTO UPLOAD ═══════════ */}
      {staff.role === "doctor" && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Camera size={18} className="text-blue-500" />
            <h3 className="font-semibold text-gray-800">Profile Photo</h3>
          </div>
          <p className="text-xs text-gray-400 mb-5">
            This photo shows up on the public website (/doctors) and in the HMS
            patient list. Use a clear headshot, ideally taken against a plain
            background.
          </p>
          <DoctorPhotoUpload
            mode="admin"
            doctorId={staff.id}
            currentPhotoUrl={staff.doctor_profile?.photo_url}
            name={`${staff.first_name} ${staff.last_name}`}
            size={112}
            onChange={handlePhotoChange}
          />
        </div>
      )}

      {/* Doctor Profile Section */}
      {staff.role === "doctor" && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Stethoscope size={18} className="text-blue-500" />
            <h3 className="font-semibold text-gray-800">Doctor Profile</h3>
          </div>

          {!editing ? (
            staff.doctor_profile ? (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Specialization",   value: staff.doctor_profile.specialization },
                  { label: "Qualification",    value: staff.doctor_profile.qualification    || "—" },
                  { label: "Experience",       value: `${staff.doctor_profile.experience_years} years` },
                  { label: "Consultation Fee", value: `₹${staff.doctor_profile.consultation_fee}` },
                  { label: "Availability",     value: staff.doctor_profile.is_available ? "Available" : "Unavailable" },
                  { label: "Reg. No.",         value: staff.doctor_profile.registration_no || "—" },
                ].map((f) => (
                  <div key={f.label} className="p-3 bg-blue-50 rounded-xl">
                    <p className="text-xs text-blue-400">{f.label}</p>
                    <p className="text-sm font-medium text-blue-800">{f.value}</p>
                  </div>
                ))}
                {staff.doctor_profile.bio && (
                  <div className="col-span-2 p-3 bg-blue-50 rounded-xl">
                    <p className="text-xs text-blue-400">Bio</p>
                    <p className="text-sm text-blue-800">{staff.doctor_profile.bio}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">
                No doctor profile yet. Click Edit to add profile.
              </p>
            )
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Specialization *", key: "specialization", placeholder: "General Medicine" },
                { label: "Qualification",    key: "qualification",  placeholder: "MBBS, MD" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{f.label}</label>
                  <input value={editProfile[f.key] || ""} onChange={(e) => setProf(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Experience (years)</label>
                <input type="number" min={0} value={editProfile.experience_years || 0}
                  onChange={(e) => setProf("experience_years", Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Consultation Fee (₹)</label>
                <input type="number" min={0} value={editProfile.consultation_fee || 0}
                  onChange={(e) => setProf("consultation_fee", Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Bio</label>
                <textarea value={editProfile.bio || ""} onChange={(e) => setProf("bio", e.target.value)}
                  rows={2} placeholder="Short bio..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Account Actions */}
      <div className="bg-white rounded-xl border border-red-100 p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Account Actions</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleResetPwd}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100">
            <RefreshCw size={14} /> Reset Password
          </button>
          {staff.is_active && (
            <button onClick={handleDeactivate}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100">
              <UserMinus size={14} /> Deactivate Account
            </button>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Reset password sets temporary password:{" "}
          <span className="font-mono font-medium text-gray-600">Hospitana@123</span>
        </p>
      </div>
    </div>
  );
}