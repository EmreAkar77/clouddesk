import { NextResponse } from "next/server";
import { getDesktopCode } from "@/lib/desktop/session";

export async function GET() {
  return NextResponse.json({ connected: Boolean(await getDesktopCode()) });
}
