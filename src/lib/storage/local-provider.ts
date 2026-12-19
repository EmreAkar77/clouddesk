import { mkdir, readFile, readdir, rename as moveFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CloudEntry, DesktopSettings } from "@/types";
import { normalizeStoragePath } from "@/lib/filesystem/paths";
import type { StorageProvider } from "./types";

const EMPTY_SETTINGS: DesktopSettings = { theme: "dark", wallpaper: "aurora" };
const MARKER = ".klasor";
const SETTINGS_FILE = ".ayarlar.json";
const CONTENT_TYPES: Record<string, string> = {
  ".txt": "text/plain; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
};

export class LocalStorageProvider implements StorageProvider {
  private readonly root = path.resolve(
    /* turbopackIgnore: true */
    process.env.CLOUD_DESK_DATA_DIR || path.join(process.cwd(), ".data", "cloud-desk"),
  );

  private desktopRoot(code: string): string {
    return path.join(this.root, code);
  }

  private resolve(code: string, relative: string): string {
    const safePath = normalizeStoragePath(relative);
    const root = this.desktopRoot(code);
    const resolved = path.resolve(root, safePath);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
      throw new Error("Dosya yolu geçersiz.");
    }
    return resolved;
  }

  async initialize(code: string): Promise<void> {
    await mkdir(this.desktopRoot(code), { recursive: true });
    for (const folder of ["Masaüstü", "Belgeler", "Resimler"]) {
      await this.createFolder(code, folder);
    }
    const welcome = this.resolve(code, "Belgeler/Merhaba.txt");
    try {
      await stat(welcome);
    } catch {
      await writeFile(welcome, "Cloud Desk'e hoş geldiniz!\nDosyalarınız bu masaüstüne özel alanda saklanır.", "utf8");
    }
    try {
      await stat(this.resolve(code, SETTINGS_FILE));
    } catch {
      await writeFile(this.resolve(code, SETTINGS_FILE), JSON.stringify(EMPTY_SETTINGS), "utf8");
    }
  }

  async list(code: string, folderPath: string): Promise<CloudEntry[]> {
    const base = this.resolve(code, folderPath);
    const entries = await readdir(base, { withFileTypes: true });
    const output: CloudEntry[] = [];
    for (const item of entries) {
      if (item.name === MARKER || item.name === SETTINGS_FILE || item.name.startsWith(".")) continue;
      const itemPath = [folderPath, item.name].filter(Boolean).join("/");
      const itemStat = await stat(path.join(base, item.name));
      output.push({
        name: item.name,
        path: itemPath,
        kind: item.isDirectory() ? "folder" : "file",
        size: item.isDirectory() ? 0 : itemStat.size,
        contentType: item.isDirectory() ? "inode/directory" : "application/octet-stream",
        updatedAt: itemStat.mtime.toISOString(),
      });
    }
    return output.sort((a, b) => Number(b.kind === "folder") - Number(a.kind === "folder") || a.name.localeCompare(b.name));
  }

  async upload(code: string, relative: string, data: Buffer, _contentType: string, overwrite = false): Promise<void> {
    const target = this.resolve(code, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data, { flag: overwrite ? "w" : "wx" });
  }

  async download(code: string, relative: string): Promise<{ data: Buffer; contentType: string }> {
    const target = this.resolve(code, relative);
    const data = await readFile(target);
    return { data, contentType: CONTENT_TYPES[path.extname(target).toLowerCase()] || "application/octet-stream" };
  }

  async delete(code: string, relative: string): Promise<void> {
    await rm(this.resolve(code, relative), { force: false });
  }

  async rename(code: string, oldPath: string, newPath: string): Promise<void> {
    const source = this.resolve(code, oldPath);
    const target = this.resolve(code, newPath);
    if (target.startsWith(`${source}${path.sep}`)) throw new Error("Klasör kendi altına taşınamaz.");
    await moveFile(source, target);
  }

  async createFolder(code: string, relative: string): Promise<void> {
    const target = this.resolve(code, relative);
    await mkdir(target, { recursive: true });
    try {
      await writeFile(path.join(target, MARKER), "", { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }

  async deleteFolder(code: string, relative: string): Promise<void> {
    await rm(this.resolve(code, relative), { recursive: true, force: false });
  }

  async readSettings(code: string): Promise<DesktopSettings> {
    try {
      return JSON.parse(await readFile(this.resolve(code, SETTINGS_FILE), "utf8")) as DesktopSettings;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return EMPTY_SETTINGS;
      throw error;
    }
  }

  async saveSettings(code: string, settings: DesktopSettings): Promise<void> {
    await writeFile(this.resolve(code, SETTINGS_FILE), JSON.stringify(settings), "utf8");
  }

  async getUsedBytes(code: string): Promise<number> {
    const walk = async (directory: string): Promise<number> => {
      let total = 0;
      for (const item of await readdir(directory, { withFileTypes: true })) {
        if (item.name.startsWith(".")) continue;
        const absolute = path.join(directory, item.name);
        total += item.isDirectory() ? await walk(absolute) : (await stat(absolute)).size;
      }
      return total;
    };
    try {
      return await walk(this.desktopRoot(code));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
      throw error;
    }
  }
}
