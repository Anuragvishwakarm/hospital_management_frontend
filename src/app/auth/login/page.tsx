"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Loader2, Hospital, Eye, EyeOff, ShieldCheck, Clock3, Activity, ArrowRight } from "lucide-react";
import { authAPI } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

const schema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(1, "Password required"),
});
type FormData = z.infer<typeof schema>;

const QUICK_FILL = [
  { label: "Admin",        email: "admin@saharahospital.com",     password: "Admin@1234",  color: "bg-purple-100 text-purple-700" },
  { label: "Doctor",       email: "doctor@saharahospital.com",    password: "Doctor@1234", color: "bg-blue-100 text-blue-700" },
  { label: "Receptionist", email: "reception@saharahospital.com", password: "Staff@1234",  color: "bg-green-100 text-green-700" },
  { label: "Accountant",   email: "accounts@saharahospital.com",  password: "Staff@1234",  color: "bg-orange-100 text-orange-700" },
];

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authAPI.login(data);
      const tokens = res.data;
      // Fetch profile
      const profileRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const user = await profileRes.json();

      if (user.role === "patient") {
        toast.error("Patients cannot login here. Use the patient portal.");
        return;
      }

      setAuth(user, tokens.access_token, tokens.refresh_token);
      toast.success(`Welcome back, ${user.first_name}!`);
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f7fb] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#071a33] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -right-32 -top-28 h-[420px] w-[420px] rounded-full border-[70px] border-blue-400/[0.07]" />
        <div className="absolute -bottom-32 -left-28 h-[380px] w-[380px] rounded-full bg-cyan-400/[0.06]" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-black/20">
            <Hospital size={24} />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-wide">HOSPITANA</p>
            <p className="text-sm text-slate-400">Sahara Hospital Management System</p>
          </div>
        </div>

        <div className="relative max-w-xl py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
            <Activity size={14} /> Connected hospital operations
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Every department.<br />One secure workspace.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-300">
            Manage patient care, appointments, billing, pharmacy, laboratory and beds from a single role-based system.
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
              <ShieldCheck className="text-cyan-300" size={22} />
              <p className="mt-3 font-semibold">Role-based access</p>
              <p className="mt-1 text-sm text-slate-400">Separate tools for every hospital team.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
              <Clock3 className="text-cyan-300" size={22} />
              <p className="mt-3 font-semibold">24-hour operations</p>
              <p className="mt-1 text-sm text-slate-400">Built for clinical and support workflows.</p>
            </div>
          </div>
        </div>

        <p className="relative text-sm text-slate-500">Sahara Hospital • Bhadohi, Uttar Pradesh</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200">
              <Hospital size={22} />
            </div>
            <div>
              <p className="font-extrabold tracking-wide text-slate-900">HOSPITANA</p>
              <p className="text-xs text-slate-500">Sahara Hospital HMS</p>
            </div>
          </div>

          <div className="mb-7">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-600">Secure staff access</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">Welcome back</h2>
            <p className="mt-2 text-base text-slate-500">Sign in with your hospital staff account.</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@saharahospital.com"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-11 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? "Signing in..." : <>Sign In <ArrowRight size={17} /></>}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-3 text-center text-xs font-medium text-slate-500">Development quick access</p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_FILL.map((q) => (
                <button key={q.label}
                  type="button"
                  onClick={() => { setValue("email", q.email); setValue("password", q.password); }}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${q.color} transition-opacity hover:opacity-80`}>
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Authorized hospital staff only • Patients use the patient portal
        </p>
      </div>
      </section>
    </main>
  );
}
