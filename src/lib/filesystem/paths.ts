import { z } from "zod";

export class PathValidationError extends Error {}

export const MAX_FILE_SIZE = 3 * 1024 * 1024;
export const MAX_DESKTOP_SIZE = 20 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES: Readonly<Record<string, readonly string[]>> = {
  ".txt": ["text/plain"],
  ".pdf": ["application/pdf"],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg", "image/pjpeg"],
  ".jpeg": ["image/jpeg", "image/pjpeg"],
  ".webp": ["image/webp"],
  ".json": ["application/json", "text/json", "text/plain"],
  ".csv": ["text/csv", "application/csv", "text/plain"],
};
export const desktopCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{3,20}$/, "Kod 3-20 karakter uzunluğunda harf veya rakam içermelidir.")
  .transform((value) => value.toUpperCase());

export function isAllowedDesktopCode(code: string): boolean {
  return code === (process.env.CLOUD_DESK_ALLOWED_CODE || "CLOUD2026").trim().toUpperCase();
}

export const desktopPathSchema = z.string().min(1).max(240);
export const settingsSchema = z.object({
  theme: z.enum(["dark", "light"]).default("dark"),
  wallpaper: z.enum(["aurora", "coast"]).default("aurora"),
});

export function normalizePath(value: string): string {
  if (value.includes("\0") || value.includes("\\")) {
    throw new PathValidationError("Geçersiz dosya yolu.");
  }
  const parts = value.split("/").filter(Boolean);
  if (parts.some((part) => part === "." || part === ".." || part.startsWith("."))) {
    throw new PathValidationError("Gizli veya geçersiz dosya yollarına erişilemez.");
  }
  if (parts.some((part) => /[<>:"|?*]/.test(part))) {
    throw new PathValidationError("Dosya veya klasör adı geçersiz karakter içeriyor.");
  }
  return parts.join("/");
}

export function normalizeStoragePath(value: string): string {
  if (value.includes("\0") || value.includes("\\")) throw new PathValidationError("Geçersiz dosya yolu.");
  const parts = value.split("/").filter(Boolean);
  if (
    parts.some(
      (part) =>
        part === "." ||
        part === ".." ||
        (part.startsWith(".") && part !== ".klasor" && part !== ".ayarlar.json"),
    ) ||
    parts.some((part) => /[<>:"|?*]/.test(part))
  ) {
    throw new PathValidationError("Geçersiz dosya yolu.");
  }
  return parts.join("/");
}

export function normalizeFolderPath(value: string): string {
  const normalized = normalizePath(value);
  if (!normalized) {
    throw new PathValidationError("Geçerli bir klasör yolu girin.");
  }
  return normalized;
}

export function validateFileName(value: string): string {
  const name = value.trim();
  if (
    !name ||
    name.length > 120 ||
    name === "." ||
    name === ".." ||
    name.startsWith(".") ||
    /[<>:"/\\|?*\x00-\x1f]/.test(name)
  ) {
    throw new PathValidationError("Dosya adı geçersiz.");
  }
  return name;
}

export function validateUploadFile(name: string, contentType: string): void {
  const safeName = validateFileName(name);
  const extension = safeName.toLowerCase().match(/(\.[^.]+$)/)?.[1] || "";
  const allowedTypes = ALLOWED_UPLOAD_TYPES[extension];
  if (!allowedTypes) {
    throw new PathValidationError("Bu dosya türüne izin verilmiyor.");
  }
  const normalizedType = contentType.split(";")[0].trim().toLowerCase();
  if (normalizedType && !allowedTypes.includes(normalizedType)) {
    throw new PathValidationError("Dosya uzantısı ile içerik türü eşleşmiyor.");
  }
}

export function validateFolderName(value: string): string {
  return validateFileName(value);
}
