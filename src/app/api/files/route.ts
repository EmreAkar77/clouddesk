import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse, requireDesktopCode } from "@/lib/api/response";
import { MAX_DESKTOP_SIZE, MAX_FILE_SIZE, normalizePath, validateFileName, validateUploadFile } from "@/lib/filesystem/paths";
import { getUploadQuotaError } from "@/lib/filesystem/quota";
import { getStorageProvider } from "@/lib/storage";

const uploadPathSchema = z.string().min(1).max(240);

export async function GET(request: Request) {
  try {
    const code = await requireDesktopCode();
    const folder = normalizePath(z.string().max(240).parse(new URL(request.url).searchParams.get("path") || ""));
    const storage = getStorageProvider();
    const [entries, usedBytes] = await Promise.all([storage.list(code, folder), storage.getUsedBytes(code)]);
    return NextResponse.json({ entries, usedBytes, quotaBytes: MAX_DESKTOP_SIZE });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const code = await requireDesktopCode();
    const form = await request.formData();
    const path = normalizePath(uploadPathSchema.parse(form.get("path")));
    const segments = path.split("/");
    const name = validateFileName(segments[segments.length - 1] || "");
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError("Yüklenecek bir dosya seçin.");
    if (file.size > MAX_FILE_SIZE) throw new ApiError("Dosya boyutu 3 MB sınırını aşıyor.", 413);
    try {
      validateUploadFile(name, file.type);
    } catch (error) {
      throw new ApiError(error instanceof Error ? error.message : "Dosya türü geçersiz.", 415);
    }
    const storage = getStorageProvider();
    const overwrite = form.get("overwrite") === "true";
    const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    const existing = (await storage.list(code, parent)).find((entry) => entry.name === name);
    if (existing?.kind === "folder") throw new ApiError("Bu ad bir klasör tarafından kullanılıyor.", 409);
    if (existing && !overwrite) throw new ApiError("Bu dosya adı zaten kullanılıyor.", 409);
    const replacedSize = overwrite ? existing?.size || 0 : 0;
    const used = await storage.getUsedBytes(code);
    const quotaError = getUploadQuotaError(file.size, used, replacedSize);
    if (quotaError) throw new ApiError(quotaError, 413);
    await storage.upload(code, path, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream", overwrite);
    return NextResponse.json({ uploaded: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const code = await requireDesktopCode();
    let payload: { path?: string } = {};
    if (request.headers.get("content-type")?.includes("application/json")) {
      payload = z.object({ path: z.string().max(240) }).parse(await request.json());
    }
    const path = normalizePath(z.string().max(240).parse(new URL(request.url).searchParams.get("path") || payload.path || ""));
    if (!path) throw new ApiError("Silinecek dosya yolu belirtilmedi.");
    await getStorageProvider().delete(code, path);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
