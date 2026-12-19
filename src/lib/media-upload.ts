"use client";

import {
  imageFileError, IMAGE_SIZE_ERROR, IMAGE_TYPE_ERROR, MAX_UPLOAD_BYTES,
} from "./media-limits";

export type MediaFolder =
  | "avatars"
  | "covers"
  | "portfolio"
  | "team"
  | "community"
  | "chat";

function isHttpUrl(value: unknown): boolean {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

/** Only called for persisted images. Demo drafts stay local and never use this endpoint. */
export async function uploadMediaImage(
  source: File | string,
  folder: MediaFolder
): Promise<string> {
  if (typeof source === "string") {
    if (isHttpUrl(source) || source.startsWith("/images/")) return source;
    if (!/^data:image\/(jpeg|png|webp|gif);base64,/i.test(source)) throw new Error(IMAGE_TYPE_ERROR);
    if (source.length - source.indexOf(",") - 1 > Math.ceil(MAX_UPLOAD_BYTES / 3) * 4) {
      throw new Error(IMAGE_SIZE_ERROR);
    }
  }

  let blob: Blob;
  try {
    blob = typeof source === "string" ? await (await fetch(source)).blob() : source;
  } catch {
    throw new Error("사진을 읽지 못했어요. 다시 선택해 주세요.");
  }
  const error = imageFileError(blob);
  if (error) throw new Error(error);

  const formData = new FormData();
  formData.append("file", blob, `${folder}.${blob.type.split("/")[1]}`);
  formData.append("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: formData }).catch(() => {
    throw new Error("사진을 전송하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
  });
  if (res.status === 413) throw new Error(IMAGE_SIZE_ERROR);
  if (res.status === 415) throw new Error(IMAGE_TYPE_ERROR);
  if (res.status === 401) throw new Error("다시 로그인한 뒤 사진을 올려 주세요.");
  if (res.status === 429) throw new Error("사진 요청이 많아요. 잠시 후 다시 시도해 주세요.");
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (!isHttpUrl(data?.url)) throw new Error("사진을 저장하지 못했어요. 다시 시도해 주세요.");
  return data.url;
}
