import { NextResponse } from "next/server";
import { z } from "zod";
import { desktopCodeSchema } from "@/lib/filesystem/paths";
import { setDesktopCookie } from "@/lib/desktop/session";
import { errorResponse } from "@/lib/api/response";
import { getStorageProvider } from "@/lib/storage";

const requestSchema = z.object({ code: desktopCodeSchema });

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.parse(await request.json());
    await getStorageProvider().initialize(parsed.code);
    const response = NextResponse.json({ connected: true });
    setDesktopCookie(response, parsed.code);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
