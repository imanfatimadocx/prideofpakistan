"use client";
import { useEffect, useState } from "react";

const MAX_MB = 8;

/** Uploads a short MP4/WebM advert video and shows its real size. */
export default function VideoUpload({
  value,
  onChange,
  label,
  hint,
  width,
  height,
}: {
  value: string;
  onChange: (url: string) => void;
  label: string;
  hint?: string;
  width: number;
  height: number;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState<{ src: string; w: number; h: number; secs: number } | null>(null);

  useEffect(() => setError(null), [value]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^video\/(mp4|webm)$/.test(file.type)) return setError("Please choose an MP4 or WebM video.");
    if (file.size > MAX_MB * 1024 * 1024)
      return setError(`Video must be under ${MAX_MB} MB. Keep it short (10–20 seconds) or compress it.`);
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/ads/video", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      onChange(json.url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const want = width / height;
  const shown = size && size.src === value ? size : null;
  const shapeOk = shown ? Math.abs(shown.w / shown.h - want) / want <= 0.08 : true;

  return (
    <div>
      <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wide mb-1.5 font-body">{label}</label>
      <div className="flex items-center gap-4">
        <div className="flex items-center justify-center flex-shrink-0 w-40 h-24 overflow-hidden border rounded-lg border-border bg-cream">
          {value ? (
            <video
              src={value}
              muted
              loop
              autoPlay
              playsInline
              className="object-contain w-full h-full"
              onLoadedMetadata={(e) =>
                setSize({ src: value, w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight, secs: e.currentTarget.duration })
              }
            />
          ) : (
            <span className="text-[11px] text-ink-muted font-body">No video</span>
          )}
        </div>
        <div className="space-y-2">
          <label
            className={`inline-block cursor-pointer bg-leaf text-white px-4 py-2 rounded-md text-xs font-semibold font-body hover:bg-leaf-dark transition-colors ${
              uploading ? "opacity-50 pointer-events-none" : ""
            }`}
          >
            {uploading ? "Uploading…" : value ? "Change video" : "Upload video"}
            <input type="file" accept="video/mp4,video/webm" className="hidden" onChange={handleFile} />
          </label>
          {value && (
            <button type="button" onClick={() => onChange("")} className="block text-xs text-red-500 font-body hover:underline">
              Remove
            </button>
          )}
        </div>
      </div>
      {hint && <p className="text-[11px] text-ink-muted font-body mt-1.5">{hint}</p>}
      {error && <p className="mt-1.5 text-[11px] text-red-500 font-body">{error}</p>}
      {shown &&
        (shapeOk ? (
          <p className="mt-1.5 text-[11px] text-green font-body">
            ✓ {shown.w} × {shown.h} px{shown.secs ? `, ${Math.round(shown.secs)} seconds` : ""} — right shape
          </p>
        ) : (
          <p className="mt-1.5 text-[11px] leading-snug text-amber-700 font-body">
            This video is {shown.w} × {shown.h} px. It should be {width} × {height} (or the same shape), so it will show smaller, with
            empty space around it.
          </p>
        ))}
    </div>
  );
}
