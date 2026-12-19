export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
export const IMAGE_SIZE_ERROR = "비어 있지 않은 5MB 이하의 사진을 선택해 주세요.";
export const IMAGE_TYPE_ERROR = "JPEG, PNG, WebP, GIF 형식의 사진을 선택해 주세요.";

/** Check before FileReader or FormData. The server independently verifies the bytes. */
export function imageFileError(file: Blob): string | null {
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return IMAGE_SIZE_ERROR;
  if (!IMAGE_ACCEPT.split(",").includes(file.type.toLowerCase())) return IMAGE_TYPE_ERROR;
  return null;
}

/** Clear immediately so the same file can be reselected, even after a failed read. */
export function readCropFile(
  input: HTMLInputElement,
  onRead: (dataUrl: string) => void,
  onError: (message: string) => void
) {
  const file = input.files?.[0];
  if (!file) return;
  input.value = "";
  const error = imageFileError(file);
  if (error) return onError(error);
  const reader = new FileReader();
  const failed = () => onError("사진을 읽지 못했어요. 다시 선택해 주세요.");
  reader.onerror = failed;
  reader.onload = () => typeof reader.result === "string" ? onRead(reader.result) : failed();
  reader.readAsDataURL(file);
}
