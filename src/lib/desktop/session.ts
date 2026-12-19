import { cookies } from "next/headers";
import { desktopCodeSchema } from "@/lib/filesystem/paths";

export const DESKTOP_COOKIE = "cloud_desk_code";
const COOKIE_AGE = 60 * 60 * 24 * 30;

export async function getDesktopCode(): Promise<string | null> {
  const value = (await cookies()).get(DESKTOP_COOKIE)?.value;
  const result = desktopCodeSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function setDesktopCookie(response: Response, code: string): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${DESKTOP_COOKIE}=${encodeURIComponent(code)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${COOKIE_AGE}${secure}`,
  );
}

export function clearDesktopCookie(response: Response): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${DESKTOP_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`,
  );
}
