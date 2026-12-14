"use client";

export type MediaFolder =
  | "avatars"
  | "covers"
  | "portfolio"
  | "team"
  | "community"
  | "chat";

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

/**
 * Uploads a File or cropped image data URL to /api/upload (Cloudflare R2 or Supabase Storage).
 * Falls back gracefully to the original data URL in local preview mode.
 */
export async function uploadMediaImage(
  source: File | string,
  folder: MediaFolder
): Promise<string> {
  if (typeof source === "string" && !source.startsWith("data:image/")) {
    return source;
  }

  try {
    const blob =
      typeof source === "string" ? await dataUrlToBlob(source) : source;
    const formData = new FormData();
    formData.append("file", blob, `${folder}.webp`);
    formData.append("folder", folder);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      if (typeof source === "string") return source;
      throw new Error("Upload failed");
    }

    const data = await res.json();
    if (typeof data.url === "string" && data.url.startsWith("http")) {
      return data.url;
    }

    // Local preview fallback
    if (typeof source === "string") {
      return source;
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("File read failed"));
      reader.readAsDataURL(source);
    });
  } catch {
    if (typeof source === "string") return source;
    throw new Error("이미지를 처리하지 못했습니다.");
  }
}
