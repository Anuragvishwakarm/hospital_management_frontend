"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { patientAPI } from "@/lib/api";
import { ArrowLeft, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function NewPatientPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    first_name: "", last_name: "", phone: "", email: "",
    dob: "", gender: "", blood_group: "", address: "",
    city: "", state: "", pincode: "",
    emergency_contact_name: "", emergency_contact_phone: "",
    allergies: "", existing_conditions: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.phone) {
      toast.error("Name and phone are required"); return;
    }
    setLoading(true);
    try {
      await patientAPI.create({
        ...form,
        email: form.email || undefined,
        dob: form.dob || undefined,
        blood_group: form.blood_group || undefined,
      });
      toast.success("Patient registered!");
      router.push("/dashboard/patients");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Registration failed");
    } finally { setLoading(false); }
  };

  const Field = ({ label, name, type = "text", required = false, options }: any) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && " *"}</label>
      {options ? (
        <select value={(form as any)[name]} onChange={(e) => set(name, e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Select</option>
          {options.map((o: string) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type={type} value={(form as any)[name]} onChange={(e) => set(name, e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      )}
    </div>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/patients" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Register Patient</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Basic Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="First Name" name="first_name" required />
            <Field label="Last Name" name="last_name" required />
            <Field label="Phone" name="phone" required />
            <Field label="Email" name="email" type="email" />
            <Field label="Date of Birth" name="dob" type="date" />
            <Field label="Gender" name="gender" options={["male", "female", "other"]} />
            <Field label="Blood Group" name="blood_group"
              options={["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]} />
          </div>
        </div>

        {/* Address */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Address</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Address" name="address" /></div>
            <Field label="City" name="city" />
            <Field label="State" name="state" />
            <Field label="Pincode" name="pincode" />
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Emergency Contact</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Contact Name" name="emergency_contact_name" />
            <Field label="Contact Phone" name="emergency_contact_phone" />
          </div>
        </div>

        {/* Medical */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Medical Info</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Allergies</label>
              <textarea value={form.allergies} onChange={(e) => set("allergies", e.target.value)}
                rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Existing Conditions</label>
              <textarea value={form.existing_conditions} onChange={(e) => set("existing_conditions", e.target.value)}
                rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60">
            {loading && <Loader2 size={14} className="animate-spin" />}
            Register Patient
          </button>
          <Link href="/dashboard/patients"
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
