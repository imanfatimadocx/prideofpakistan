import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { saveVideo } from "@/app/lib/storage";

/** Short banner videos only: they are stored in the database like images. */
const VIDEO_MAX_MB = 8;

// POST - upload an advert video (MP4 or WebM)
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "No file" }, { status: 400 });
    if (file.size > VIDEO_MAX_MB * 1024 * 1024)
      return NextResponse.json(
        { error: `Video must be under ${VIDEO_MAX_MB} MB. Keep it short (10–20 seconds) or compress it.` },
        { status: 400 },
      );
    let url: string;
    try {
      url = await saveVideo(Buffer.from(await file.arrayBuffer()), "ads");
    } catch (err) {
      if ((err as Error).message === "Unsupported video type")
        return NextResponse.json({ error: "Only MP4 or WebM videos can be uploaded." }, { status: 400 });
      throw err;
    }
    return NextResponse.json({ url });
  } catch (err) {
    console.error("Ad video upload error:", err);
    return NextResponse.json(
      { error: "Upload failed. If it keeps failing, the video may be too large for the database – try a smaller file." },
      { status: 500 },
    );
  }
}
