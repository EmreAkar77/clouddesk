import { MAX_DESKTOP_SIZE, MAX_FILE_SIZE } from "./paths";

export function getUploadQuotaError(fileSize: number, usedBytes: number, replacedBytes = 0): string | null {
  if (fileSize > MAX_FILE_SIZE) return "Dosya boyutu 3 MB sınırını aşıyor.";
  if (usedBytes - replacedBytes + fileSize > MAX_DESKTOP_SIZE) {
    return "Bu masaüstünün 20 MB depolama kotası doluyor.";
  }
  return null;
}
