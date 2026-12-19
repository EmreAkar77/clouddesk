import { NextResponse } from "next/server";
import { clearDesktopCookie } from "@/lib/desktop/session";

export async function POST() {
  const response = NextResponse.json({ connected: false });
  clearDesktopCookie(response);
  return response;
}
