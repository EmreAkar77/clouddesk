import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse, requireDesktopCode } from "@/lib/api/response";
import { normalizeFolderPath, normalizePath, validateFolderName } from "@/lib/filesystem/paths";
import { getStorageProvider } from "@/lib/storage";

const createSchema = z.object({
  parent: z.string().max(240).default(""),
  name: z.string().min(1).max(120),
});
const renameSchema = z.object({
  path: z.string().min(1).max(240),
  name: z.string().min(1).max(120),
});
const deleteSchema = z.object({ path: z.string().min(1).max(240) });

export async function GET(request: Request) {
  try {
    const code = await requireDesktopCode();
    const path = normalizePath(z.string().max(240).parse(new URL(request.url).searchParams.get("path") || ""));
    const entries = await getStorageProvider().list(code, path);
    return NextResponse.json({ entries });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const code = await requireDesktopCode();
    const { parent, name } = createSchema.parse(await request.json());
    const safeParent = normalizePath(parent);
    const folderPath = normalizeFolderPath([safeParent, validateFolderName(name)].filter(Boolean).join("/"));
    const siblings = await getStorageProvider().list(code, safeParent);
    if (siblings.some((entry) => entry.name === name.trim())) throw new ApiError("Bu ad zaten kullanılıyor.", 409);
    await getStorageProvider().createFolder(code, folderPath);
    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const code = await requireDesktopCode();
    const { path, name } = renameSchema.parse(await request.json());
    const oldPath = normalizePath(path);
    const safeName = validateFolderName(name);
    const parent = oldPath.includes("/") ? oldPath.slice(0, oldPath.lastIndexOf("/")) : "";
    const newPath = [parent, safeName].filter(Boolean).join("/");
    if (!newPath) throw new ApiError("Klasör adı geçersiz.");
    if (newPath === oldPath) return NextResponse.json({ renamed: false });
    const storage = getStorageProvider();
    const siblings = await storage.list(code, parent);
    if (!siblings.some((entry) => entry.path === oldPath)) throw new ApiError("Dosya veya klasör bulunamadı.", 404);
    if (siblings.some((entry) => entry.name === safeName && entry.path !== oldPath)) throw new ApiError("Bu ad zaten kullanılıyor.", 409);
    await storage.rename(code, oldPath, newPath);
    return NextResponse.json({ renamed: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const code = await requireDesktopCode();
    const { path } = deleteSchema.parse(await request.json());
    const safePath = normalizeFolderPath(path);
    const parent = safePath.includes("/") ? safePath.slice(0, safePath.lastIndexOf("/")) : "";
    const storage = getStorageProvider();
    const entry = (await storage.list(code, parent)).find((item) => item.path === safePath);
    if (!entry || entry.kind !== "folder") throw new ApiError("Klasör bulunamadı.", 404);
    await storage.deleteFolder(code, safePath);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
