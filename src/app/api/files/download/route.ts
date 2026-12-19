import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse, requireDesktopCode } from "@/lib/api/response";
import { normalizePath } from "@/lib/filesystem/paths";
import { getStorageProvider } from "@/lib/storage";

export async function GET(request: Request) {
  try {
    const code = await requireDesktopCode();
    const path = normalizePath(z.string().max(240).parse(new URL(request.url).searchParams.get("path") || ""));
    if (!path) throw new ApiError("İndirilecek dosya yolu belirtilmedi.");
    const result = await getStorageProvider().download(code, path);
    const name = path.split("/").pop() || "dosya";
    return new NextResponse(new Uint8Array(result.data), {
      headers: {
        "Content-Type": result.contentType,
        "Content-Length": String(result.data.length),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
