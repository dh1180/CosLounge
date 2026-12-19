import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isR2Configured } from "@/lib/env";
import { MAX_UPLOAD_BYTES, IMAGE_SIZE_ERROR, IMAGE_TYPE_ERROR } from "@/lib/media-limits";
import {
  checkRateLimit,
  detectImageMime,
  getClientIp,
  mimeToExtension,
} from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ALLOWED_FOLDERS = new Set([
  "avatars",
  "covers",
  "portfolio",
  "team",
  "community",
  "chat",
]);

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`upload:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "업로드 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
      { status: 429 }
    );
  }

  // Both storage providers require an authenticated account. Demo mode is client-only.
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "사진 저장소를 사용할 수 없습니다." },
      { status: 503 }
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "이미지 업로드는 로그인 후 이용할 수 있습니다." },
      { status: 401 }
    );
  }
  // Reject oversized multipart requests before allocating their body. File size is checked again below.
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 64 * 1024) {
    return NextResponse.json({ error: IMAGE_SIZE_ERROR }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "유효한 멀티파트 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const rawFolder = String(formData.get("folder") || "portfolio");
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "portfolio";

  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: "업로드할 이미지 파일이 필요합니다." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: IMAGE_SIZE_ERROR },
      { status: 413 }
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMime(buffer);
  if (!detectedMime) {
    return NextResponse.json(
      { error: IMAGE_TYPE_ERROR },
      { status: 415 }
    );
  }

  const ext = mimeToExtension(detectedMime);
  const objectKey = `uploads/${user.id}/${folder}/${crypto.randomUUID()}.${ext}`;

  // 1. Prefer Cloudflare R2 (Zero egress) when configured
  if (isR2Configured()) {
    try {
      const s3 = new S3Client({
        region: "auto",
        endpoint: `https://${process.env.R2_ACCOUNT_ID!.trim()}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
        },
      });

      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME!.trim(),
          Key: objectKey,
          Body: buffer,
          ContentType: detectedMime,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );

      const basePublicUrl = process.env.R2_PUBLIC_URL!.trim().replace(/\/+$/, "");
      return NextResponse.json({
        url: `${basePublicUrl}/${objectKey}`,
        storage: "r2",
        mime: detectedMime,
        bytes: buffer.byteLength,
      });
    } catch {
      return NextResponse.json(
        { error: "R2 이미지 스토리지 업로드에 실패했습니다." },
        { status: 502 }
      );
    }
  }

  // 2. Fallback to Supabase Storage (coslounge-media bucket)
  try {
    const { error } = await supabase.storage
      .from("coslounge-media")
      .upload(objectKey, buffer, {
        contentType: detectedMime,
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      return NextResponse.json(
        { error: "이미지 스토리지 업로드에 실패했습니다." },
        { status: 502 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from("coslounge-media")
      .getPublicUrl(objectKey);

    return NextResponse.json({
      url: publicUrlData.publicUrl,
      storage: "supabase",
      mime: detectedMime,
      bytes: buffer.byteLength,
    });
  } catch {
    return NextResponse.json(
      { error: "이미지 스토리지 업로드에 실패했습니다." },
      { status: 502 }
    );
  }
}
