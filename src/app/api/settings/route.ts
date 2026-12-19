import { NextResponse } from "next/server";
import { settingsSchema } from "@/lib/filesystem/paths";
import { errorResponse, requireDesktopCode } from "@/lib/api/response";
import { getStorageProvider } from "@/lib/storage";

export async function GET() {
  try {
    const code = await requireDesktopCode();
    const settings = await getStorageProvider().readSettings(code);
    return NextResponse.json(settings);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    const code = await requireDesktopCode();
    const settings = settingsSchema.parse(await request.json());
    await getStorageProvider().saveSettings(code, settings);
    return NextResponse.json({ saved: true });
  } catch (error) {
    return errorResponse(error);
  }
}
