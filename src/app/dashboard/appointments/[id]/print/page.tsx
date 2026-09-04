"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { appointmentAPI } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Printer, Download, ArrowLeft, Calendar } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function PrescriptionPrintPage() {
  const params = useParams();
  const aptId  = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router = useRouter();

  const [apt, setApt]     = useState<any>(null);
  const [rx, setRx]       = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!aptId || isNaN(aptId)) { router.push("/dashboard/appointments"); return; }
    Promise.all([appointmentAPI.get(aptId), appointmentAPI.getPrescription(aptId)])
      .then(([a, r]) => { setApt(a.data); setRx(r.data); })
      .catch(() => { toast.error("Prescription not found"); router.push(`/dashboard/appointments/${aptId}`); })
      .finally(() => setLoading(false));
  }, [aptId]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );
  if (!apt || !rx) return null;

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #rx-root, #rx-root * { visibility: visible; }
          #rx-root { position: fixed; top: 0; left: 0; width: 100%; }
          .no-print { display: none !important; }
          @page { margin: 10mm; size: A4; }
        }
      `}</style>

      {/* Action Bar */}
      <div className="no-print flex items-center justify-between mb-6 max-w-2xl mx-auto">
        <Link href={`/dashboard/appointments/${aptId}`}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Appointment
        </Link>
        <div className="flex gap-3">
          <button onClick={() => window.print()}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <Printer size={15} /> Print
          </button>
          <button onClick={() => window.print()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {/* Prescription */}
      <div id="rx-root" className="max-w-2xl mx-auto bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">

        {/* Header */}
        <div className="bg-blue-700 px-8 py-5 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-wide">SAHARA HOSPITAL</h1>
              <p className="text-blue-200 text-xs mt-0.5">SH 5, Rajpura Chauraha, Bhadohi UP 221401</p>
              <p className="text-blue-200 text-xs">Ph: 084299 33131</p>
            </div>
            <div className="text-right">
              <p className="text-blue-100 text-xs font-semibold uppercase tracking-widest">Prescription</p>
              <p className="text-white font-bold mt-1">Rx #{aptId}</p>
              <p className="text-blue-200 text-xs mt-1">{formatDate(rx.created_at)}</p>
            </div>
          </div>
        </div>

        {/* Patient + Doctor */}
        <div className="px-8 py-4 bg-gray-50 border-b border-gray-100">
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Patient</p>
              <p className="font-bold text-gray-900">{apt.patient_name}</p>
              <p className="text-gray-500 text-xs mt-0.5">Token #{apt.token_number}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Doctor</p>
              <p className="font-bold text-gray-900">{apt.doctor_name}</p>
              <p className="text-gray-500 text-xs mt-0.5">{formatDate(apt.appointment_date)} · {apt.appointment_time}</p>
            </div>
          </div>
        </div>

        {/* Diagnosis */}
        {rx.diagnosis && (
          <div className="px-8 pt-5 pb-3">
            <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Diagnosis</p>
            <p className="text-gray-900 font-semibold text-base">{rx.diagnosis}</p>
          </div>
        )}

        {/* Medicines */}
        {rx.medicines?.length > 0 && (
          <div className="px-8 py-4">
            <p className="text-xs text-gray-400 uppercase font-semibold mb-3">Medicines</p>
            <div className="space-y-3">
              {rx.medicines.map((med: any, i: number) => (
                <div key={i} className="flex gap-4 pb-3 border-b border-gray-100 last:border-0">
                  <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900">{med.medicine_name}</p>
                    <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-600">
                      {med.dosage    && <span>Dosage: <b>{med.dosage}</b></span>}
                      {med.frequency && <span>Frequency: <b>{med.frequency}</b></span>}
                      {med.duration  && <span>Duration: <b>{med.duration}</b></span>}
                    </div>
                    {med.instructions && (
                      <p className="text-xs text-gray-500 mt-1 italic">* {med.instructions}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {rx.notes && (
          <div className="px-8 pb-4">
            <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Doctor Notes</p>
            <p className="text-gray-700 text-sm">{rx.notes}</p>
          </div>
        )}

        {/* Follow-up */}
        {rx.follow_up_date && (
          <div className="mx-8 mb-5 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <Calendar size={16} className="text-orange-500 shrink-0" />
            <div>
              <p className="text-xs text-orange-500 font-semibold uppercase">Follow-up Visit</p>
              <p className="text-orange-800 font-bold">{formatDate(rx.follow_up_date)}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-8 py-4 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <div>
              <p className="font-medium text-gray-500">Sahara Hospital</p>
              <p>Computer generated prescription · Valid with doctor seal</p>
            </div>
            <div className="text-right border-t border-gray-300 pt-6 mt-4">
              <p className="text-gray-500 font-medium">{apt.doctor_name}</p>
              <p>Doctor Signature</p>
            </div>
          </div>
          <p className="text-center text-gray-300 text-xs mt-3">
            Generated: {formatDateTime(new Date().toISOString())}
          </p>
        </div>
      </div>
    </>
  );
}