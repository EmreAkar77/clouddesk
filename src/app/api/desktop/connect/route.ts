import { NextResponse } from "next/server";
import { z } from "zod";
import { desktopCodeSchema, isAllowedDesktopCode } from "@/lib/filesystem/paths";
import { ApiError } from "@/lib/api/response";
import { setDesktopCookie } from "@/lib/desktop/session";
import { errorResponse } from "@/lib/api/response";
import { getStorageProvider } from "@/lib/storage";

const requestSchema = z.object({ code: desktopCodeSchema });

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.parse(await request.json());
    if (!isAllowedDesktopCode(parsed.code)) {
      throw new ApiError("Bu masaüstü kodu bulunamadı.", 404);
    }
    await getStorageProvider().initialize(parsed.code);
    const response = NextResponse.json({ connected: true });
    setDesktopCookie(response, parsed.code);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
