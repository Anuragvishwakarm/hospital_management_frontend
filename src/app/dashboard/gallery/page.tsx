"use client";

import PhotoGalleryUpload from "@/components/PhotoGalleryUpload";
import { useAuthStore } from "@/store/auth";
import { ShieldAlert } from "lucide-react";

export default function GalleryPage() {
  const { user } = useAuthStore();

  if (user?.role !== "admin") {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-3">
        <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-800">Admin only</p>
          <p className="text-sm text-amber-700 mt-1">
            Managing hospital-wide photos is restricted to administrators.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Hospital Gallery</h1>
        <p className="text-gray-500 text-sm">
          Photos shown on the public website's Home and About pages.
        </p>
      </div>

      <PhotoGalleryUpload
        kind="hospital"
        title="Facility photos"
        description="Exteriors, reception, equipment, operation theatres — anything you want people to see before they walk in. Maximum 20 photos."
        categoryOptions={[
          "exterior",
          "reception",
          "equipment",
          "operation-theatre",
          "laboratory",
          "team",
        ]}
      />

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 text-sm">
        <p className="font-medium text-blue-900 mb-2">Tips for good photos</p>
        <ul className="text-blue-700 space-y-1.5 list-disc list-inside">
          <li>Shoot in daylight if possible — fluorescent tube lighting looks clinical and cold</li>
          <li>Wide shots of clean rooms work better than tight equipment close-ups</li>
          <li>Avoid photos with patients or staff faces unless you have written consent</li>
          <li>Portrait orientation rarely works in galleries — prefer landscape</li>
          <li>Label each photo with a clear caption — it also helps SEO</li>
        </ul>
      </div>
    </div>
  );
}