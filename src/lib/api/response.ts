import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { PathValidationError } from "@/lib/filesystem/paths";
import { StorageConfigurationError, StorageNotFoundError } from "@/lib/storage/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError || error instanceof PathValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof StorageNotFoundError) {
    return NextResponse.json({ error: error.message || "İstenen dosya veya klasör bulunamadı." }, { status: 404 });
  }
  if (error instanceof StorageConfigurationError) {
    console.error("Cloud Desk storage configuration error", error);
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (code === "ENOENT") return NextResponse.json({ error: "İstenen dosya veya klasör bulunamadı." }, { status: 404 });
    if (code === "EEXIST") return NextResponse.json({ error: "Bu ad zaten kullanılıyor." }, { status: 409 });
    if (code === "EISDIR" || code === "ENOTDIR") return NextResponse.json({ error: "İşlem türü bu dosya yolu için geçerli değil." }, { status: 400 });
  }
  if (error instanceof Error && error.message.startsWith("Blob")) {
    console.error("Cloud Desk storage provider error", error);
    return NextResponse.json({ error: "Bulut depolama işlemi tamamlanamadı." }, { status: 502 });
  }
  console.error("Unexpected Cloud Desk API error", error);
  return NextResponse.json({ error: "Beklenmeyen bir sunucu hatası oluştu." }, { status: 500 });
}

export async function requireDesktopCode(): Promise<string> {
  const { getDesktopCode } = await import("@/lib/desktop/session");
  const code = await getDesktopCode();
  if (!code) throw new ApiError("Önce bir masaüstü koduyla bağlantı kurun.", 401);
  return code;
}
