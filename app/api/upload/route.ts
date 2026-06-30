import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "incident-photos";

export async function POST(req: NextRequest) {
  const supabaseUrl    = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log("[/api/upload] NEXT_PUBLIC_SUPABASE_URL present:", !!supabaseUrl);
  console.log("[/api/upload] SUPABASE_SERVICE_ROLE_KEY present:", !!serviceRoleKey);

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Supabase is not configured — add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local" },
      { status: 500 }
    );
  }

  // Service-role client bypasses all RLS — stays server-side only
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // ── Parse file from multipart body ───────────────────────────────────────
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[/api/upload] Failed to parse form data:", msg);
    return NextResponse.json({ error: `Invalid form data: ${msg}` }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file field in request" }, { status: 400 });
  }

  // ── Ensure bucket exists (idempotent) ────────────────────────────────────
  const { error: bucketErr } = await supabase.storage.createBucket(BUCKET, {
    public:           true,           // public read — URLs work without auth
    allowedMimeTypes: ["image/*"],
    fileSizeLimit:    10_485_760,     // 10 MB
  });

  if (bucketErr) {
    const already = bucketErr.message.toLowerCase().includes("already exists") ||
                    bucketErr.message.includes("409") ||
                    bucketErr.message.includes("Duplicate");
    if (!already) {
      console.warn("[/api/upload] Bucket create warning (non-fatal):", bucketErr.message);
    }
  } else {
    console.log("[/api/upload] Bucket created:", BUCKET);
  }

  // ── Upload ────────────────────────────────────────────────────────────────
  const ext  = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `manual/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const { data: uploadData, error: uploadErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (uploadErr) {
    console.error("[/api/upload] Upload error:", uploadErr.message);
    return NextResponse.json({ error: uploadErr.message }, { status: 500 });
  }

  // ── Return public URL ─────────────────────────────────────────────────────
  const { data: urlData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(uploadData.path);

  console.log("[/api/upload] Uploaded:", urlData.publicUrl);
  return NextResponse.json({ url: urlData.publicUrl });
}
