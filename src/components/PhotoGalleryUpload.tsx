"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2, Upload, ImageOff, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { uploadAPI } from "@/lib/api";


type Photo = {
  id: number;
  photo_url: string;
  caption?: string | null;
  category?: string | null;
};

type Props = {
  /** "ward" requires entityId; "hospital" is a shared pool. */
  kind: "ward" | "hospital";
  /** Required for kind="ward". */
  entityId?: number;
  /** Max photos in this gallery. Default 5 for ward, 20 for hospital. */
  maxPhotos?: number;
  /** Optional — hospital photos only, for categorization. */
  categoryOptions?: string[];
  /** Title shown above the gallery. */
  title?: string;
  /** Short instructional text under the title. */
  description?: string;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://localhost:8000";

function resolveUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function PhotoGalleryUpload({
  kind,
  entityId,
  maxPhotos,
  categoryOptions,
  title,
  description,
}: Props) {
  const cap = maxPhotos ?? (kind === "ward" ? 5 : 20);

  const fileRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("");

  const load = async () => {
    if (kind === "ward" && !entityId) return;
    setLoading(true);
    try {
      const res =
        kind === "ward"
          ? await uploadAPI.listWardPhotos(entityId!)
          : await uploadAPI.listHospitalPhotos();
      setPhotos(res.data);
    } catch {
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, entityId]);

  const handleFile = async (f: File) => {
    if (kind === "ward" && !entityId) {
      toast.error("Missing ward id.");
      return;
    }
    if (photos.length >= cap) {
      toast.error(`Max ${cap} photos. Delete one first.`);
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB.");
      return;
    }
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) {
      toast.error("Use JPG, PNG, or WEBP.");
      return;
    }

    setUploading(true);
    try {
      const res =
        kind === "ward"
          ? await uploadAPI.uploadWardPhoto(entityId!, f, caption || undefined)
          : await uploadAPI.uploadHospitalPhoto(
              f,
              caption || undefined,
              category || undefined,
            );
      setPhotos((prev) => [...prev, res.data]);
      setCaption("");
      setCategory("");
      toast.success("Photo added!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const remove = async (photo: Photo) => {
    if (!confirm("Remove this photo?")) return;
    try {
      if (kind === "ward") {
        await uploadAPI.deleteWardPhoto(entityId!, photo.id);
      } else {
        await uploadAPI.deleteHospitalPhoto(photo.id);
      }
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      toast.success("Photo removed.");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Delete failed.");
    }
  };

  const canUpload = photos.length < cap && !uploading;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      {(title || description) && (
        <div className="mb-5">
          {title && (
            <div className="flex items-center gap-2">
              <Camera size={18} className="text-blue-500" />
              <h3 className="font-semibold text-gray-800">{title}</h3>
              <span className="ml-auto text-xs text-gray-400">
                {photos.length} / {cap}
              </span>
            </div>
          )}
          {description && (
            <p className="text-xs text-gray-400 mt-2">{description}</p>
          )}
        </div>
      )}

      {/* Upload row — caption, category, file input */}
      {canUpload && (
        <div className="mb-5 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-300 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption (optional) — e.g. Semi-private room interior"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {kind === "hospital" && categoryOptions && categoryOptions.length > 0 && (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Any category</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium text-sm border border-blue-200 disabled:opacity-60 transition"
          >
            {uploading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Uploading...
              </>
            ) : (
              <>
                <Upload size={16} /> Upload photo
              </>
            )}
          </button>
          <p className="text-[11px] text-gray-400 text-center">
            JPG, PNG, or WEBP. Max 5 MB.
          </p>
        </div>
      )}

      {/* Gallery */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="aspect-[4/3] rounded-lg bg-gray-100 animate-pulse"
            />
          ))}
        </div>
      ) : photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-gray-400">
          <ImageOff size={28} strokeWidth={1.3} />
          <p className="text-sm mt-2">No photos yet</p>
          {!canUpload && (
            <p className="text-xs mt-1">Reached the {cap}-photo limit.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {photos.map((p) => (
            <div
              key={p.id}
              className="group relative aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveUrl(p.photo_url) || ""}
                alt={p.caption || `Photo ${p.id}`}
                className="w-full h-full object-cover"
              />
              {p.caption && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 py-1.5">
                  <p className="text-[11px] text-white line-clamp-1">
                    {p.caption}
                  </p>
                </div>
              )}
              <button
                onClick={() => remove(p)}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-red-600 opacity-0 group-hover:opacity-100 hover:bg-white transition"
                title="Remove photo"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          {/* Add-more tile at the end if under cap */}
          {canUpload && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="aspect-[4/3] rounded-lg border-2 border-dashed border-gray-300 hover:border-blue-500 hover:bg-blue-50 text-gray-400 hover:text-blue-600 flex flex-col items-center justify-center transition"
            >
              <Plus size={24} strokeWidth={1.3} />
              <span className="text-xs mt-1">Add more</span>
            </button>
          )}
        </div>
      )}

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