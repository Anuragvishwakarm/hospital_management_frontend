"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { uploadAPI } from "@/lib/api";

type Props = {
  /** The doctor's user_id. Required when mode="admin". */
  doctorId?: number;
  /** "admin" uploads for any doctor; "self" uploads for the logged-in doctor. */
  mode: "admin" | "self";
  /** Current photo URL (relative `/uploads/...` or absolute). Optional. */
  currentPhotoUrl?: string | null;
  /** Doctor's full name for initials fallback. */
  name: string;
  /** Called after a successful upload or delete. Receives the new URL (or null). */
  onChange?: (newUrl: string | null) => void;
  /** Visual size in px. Default 120. */
  size?: number;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://localhost:8000";

function resolvePhotoUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  // Relative path like /uploads/doctors/7.jpg → prefix with API host
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function DoctorPhotoUpload({
  doctorId,
  mode,
  currentPhotoUrl,
  name,
  onChange,
  size = 120,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [localUrl, setLocalUrl] = useState<string | null>(resolvePhotoUrl(currentPhotoUrl));

  const initials = (name || "DR")
    .replace(/^dr\.?\s*/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleFile = async (f: File) => {
    if (mode === "admin" && !doctorId) {
      toast.error("doctorId is required in admin mode.");
      return;
    }

    // Client-side pre-check — backend also validates
    if (f.size > 3 * 1024 * 1024) {
      toast.error("Image must be under 3 MB.");
      return;
    }
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) {
      toast.error("Use JPG, PNG, or WEBP.");
      return;
    }

    setUploading(true);
    try {
      const res =
        mode === "admin"
          ? await uploadAPI.doctorPhotoByAdmin(doctorId!, f)
          : await uploadAPI.myDoctorPhoto(f);

      const newUrl = resolvePhotoUrl(res.data.photo_url);
      // Cache-bust so browser refetches (overwrite with same filename)
      const withBust = newUrl ? `${newUrl}?t=${Date.now()}` : null;
      setLocalUrl(withBust);
      onChange?.(res.data.photo_url);
      toast.success("Photo updated!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDelete = async () => {
    if (!localUrl) return;
    if (!confirm("Remove this photo?")) return;
    const targetId = mode === "admin" ? doctorId! : 0; // 0 means self
    setUploading(true);
    try {
      // For self mode, we still need the ID — the component must be given
      // the logged-in doctor's own id in that case.
      await uploadAPI.deleteDoctorPhoto(targetId || doctorId!);
      setLocalUrl(null);
      onChange?.(null);
      toast.success("Photo removed.");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Delete failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      {/* Avatar */}
      <div
        className="relative rounded-full overflow-hidden bg-blue-600 flex items-center justify-center shrink-0 group"
        style={{ width: size, height: size }}
      >
        {localUrl ? (
          <img src={localUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-white font-bold" style={{ fontSize: size * 0.36 }}>
            {initials}
          </span>
        )}

        {/* Hover overlay */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer disabled:cursor-wait"
          aria-label="Change photo"
        >
          {uploading ? (
            <Loader2 size={24} className="text-white animate-spin" />
          ) : (
            <Camera size={24} className="text-white" />
          )}
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-2 min-w-0">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 transition"
        >
          {uploading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Upload size={14} />
          )}
          {localUrl ? "Change photo" : "Upload photo"}
        </button>

        {localUrl && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50 transition"
          >
            <Trash2 size={14} /> Remove
          </button>
        )}

        <p className="text-xs text-gray-400">JPG, PNG, or WEBP. Max 3&nbsp;MB.</p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
    </div>
  );
}