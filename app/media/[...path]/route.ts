import { NextRequest } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { prisma } from "@/app/lib/prisma";
import { uploadRoot, MIME_BY_EXT } from "@/app/lib/storage";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "public, max-age=31536000, immutable",
  "X-Content-Type-Options": "nosniff",
};

/** Serves images saved in the database at /media/... */
/** Answers a "Range: bytes=a-b" request with just that part (needed for video on iPhone/Safari). */
function partial(data: Uint8Array<ArrayBuffer>, mime: string, range: string | null): Response {
  const total = data.length;
  const base = { ...HEADERS, "Content-Type": mime, "Accept-Ranges": "bytes" };
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (!m || (!m[1] && !m[2])) {
    return new Response(data, { headers: { ...base, "Content-Length": String(total) } });
  }
  let start = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]));
  let end = m[1] && m[2] ? Number(m[2]) : total - 1;
  end = Math.min(end, total - 1);
  if (start > end || start >= total) {
    return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${total}` } });
  }
  start = Math.max(0, start);
  return new Response(data.subarray(start, end + 1), {
    status: 206,
    headers: { ...base, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(end - start + 1) },
  });
}

/** Serves images and advert videos saved in the database at /media/... */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: parts } = await params;
  const rel = (parts ?? []).map((p) => decodeURIComponent(p)).join("/");
  if (!rel || rel.includes("..")) return new Response("Not found", { status: 404 });

  // 1) the database (normal case)
  const m = await prisma.media.findUnique({ where: { path: rel } });
  if (m) {
    return partial(new Uint8Array(m.data), m.mime, req.headers.get("range"));
  }

  // 2) fallback: an old file on disk (./storage locally, or UPLOAD_DIR if set)
  const ext = path.extname(rel).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  const root = uploadRoot();
  const full = path.resolve(root, ...rel.split("/"));
  if (mime && full.startsWith(root + path.sep)) {
    try {
      const data = await fs.readFile(full);
      return new Response(new Uint8Array(data), { headers: { ...HEADERS, "Content-Type": mime } });
    } catch {}
  }
  return new Response("Not found", { status: 404 });
}
