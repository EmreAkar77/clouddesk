import { createHmac } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import type { CloudEntry, DesktopSettings } from "@/types";
import { normalizeStoragePath } from "@/lib/filesystem/paths";
import { StorageNotFoundError, type StorageProvider } from "./types";

const EMPTY_SETTINGS: DesktopSettings = { theme: "dark", wallpaper: "aurora" };
const MARKER = ".klasor";
const SETTINGS_FILE = ".ayarlar.json";

export class VercelBlobStorageProvider implements StorageProvider {
  private tenantPrefix(code: string): string {
    const secret = process.env.CLOUD_DESK_NAMESPACE_SECRET;
    if (!secret || secret.length < 32) throw new Error("CLOUD_DESK_NAMESPACE_SECRET en az 32 karakter olmalıdır.");
    return createHmac("sha256", secret).update(code).digest("hex");
  }

  private key(code: string, relative: string): string {
    const safe = normalizeStoragePath(relative);
    return `cloud-desk/${this.tenantPrefix(code)}/${safe}`;
  }

  private async all(code: string) {
    const prefix = `cloud-desk/${this.tenantPrefix(code)}/`;
    const blobs = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return blobs;
  }

  async initialize(code: string): Promise<void> {
    for (const folder of ["Masaüstü", "Belgeler", "Resimler"]) {
      const key = this.key(code, `${folder}/${MARKER}`);
      const existing = (await this.all(code)).some((blob) => blob.pathname === key);
      if (!existing) await put(key, Buffer.alloc(0), { access: "private", addRandomSuffix: false });
    }
    const files = await this.all(code);
    if (!files.some((blob) => blob.pathname === this.key(code, "Belgeler/Merhaba.txt"))) {
      await put(this.key(code, "Belgeler/Merhaba.txt"), "Cloud Desk'e hoş geldiniz!\nDosyalarınız bu masaüstüne özel alanda saklanır.", {
        access: "private",
        addRandomSuffix: false,
        contentType: "text/plain; charset=utf-8",
      });
    }
    if (!files.some((blob) => blob.pathname === this.key(code, SETTINGS_FILE))) {
      await put(this.key(code, SETTINGS_FILE), JSON.stringify(EMPTY_SETTINGS), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
      });
    }
  }

  async list(code: string, folderPath: string): Promise<CloudEntry[]> {
    const prefix = this.key(code, folderPath ? `${folderPath}/` : "");
    const all = await this.all(code);
    if (folderPath) {
      const directory = this.key(code, folderPath);
      if (!all.some((blob) => blob.pathname.startsWith(`${directory}/`))) {
        throw new StorageNotFoundError("Klasör bulunamadı.");
      }
    }
    const immediate = new Map<string, CloudEntry>();
    for (const blob of all) {
      if (!blob.pathname.startsWith(prefix)) continue;
      const suffix = blob.pathname.slice(prefix.length);
      if (!suffix || suffix === SETTINGS_FILE) continue;
      const slash = suffix.indexOf("/");
      const name = slash < 0 ? suffix : suffix.slice(0, slash);
      if (name.startsWith(".")) continue;
      const itemPath = [folderPath, name].filter(Boolean).join("/");
      const isFolder = slash >= 0 || suffix === MARKER;
      if (!immediate.has(name) || isFolder) {
        immediate.set(name, {
          name,
          path: itemPath,
          kind: isFolder ? "folder" : "file",
          size: isFolder ? 0 : blob.size,
          contentType: isFolder ? "inode/directory" : "application/octet-stream",
          updatedAt: blob.uploadedAt.toISOString(),
        });
      }
    }
    return Array.from(immediate.values()).sort(
      (a, b) => Number(b.kind === "folder") - Number(a.kind === "folder") || a.name.localeCompare(b.name),
    );
  }

  async upload(code: string, relative: string, data: Buffer, contentType: string, overwrite = false): Promise<void> {
    await put(this.key(code, relative), Buffer.from(data), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: overwrite,
      contentType,
    });
  }

  async download(code: string, relative: string): Promise<{ data: Buffer; contentType: string }> {
    const result = await get(this.key(code, relative), { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) throw new StorageNotFoundError("Dosya bulunamadı.");
    return {
      data: Buffer.from(await new Response(result.stream).arrayBuffer()),
      contentType: result.blob.contentType || "application/octet-stream",
    };
  }

  async delete(code: string, relative: string): Promise<void> {
    const blob = (await this.all(code)).find((item) => item.pathname === this.key(code, relative));
    if (!blob) throw new StorageNotFoundError("Dosya bulunamadı.");
    await del(blob.url);
  }

  async rename(code: string, oldPath: string, newPath: string): Promise<void> {
    if (newPath.startsWith(`${oldPath}/`)) throw new Error("Klasör kendi altına taşınamaz.");
    const oldKey = this.key(code, oldPath);
    const related = (await this.all(code)).filter((blob) => blob.pathname === oldKey || blob.pathname.startsWith(`${oldKey}/`));
    if (!related.length) throw new StorageNotFoundError("Dosya veya klasör bulunamadı.");
    for (const blob of related) {
      const source = await get(blob.pathname, { access: "private", useCache: false });
      if (!source || source.statusCode !== 200) throw new Error("Bulut dosyası kopyalanamadı.");
      const suffix = blob.pathname.slice(oldKey.length);
      await put(`${this.key(code, newPath)}${suffix}`, source.stream, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: source.blob.contentType || "application/octet-stream",
      });
    }
    await del(related.map((blob) => blob.url));
  }

  async createFolder(code: string, relative: string): Promise<void> {
    await put(this.key(code, `${relative}/${MARKER}`), Buffer.alloc(0), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/octet-stream",
    });
  }

  async deleteFolder(code: string, relative: string): Promise<void> {
    const prefix = `${this.key(code, relative)}/`;
    const related = (await this.all(code)).filter((blob) => blob.pathname.startsWith(prefix));
    if (!related.length) throw new StorageNotFoundError("Klasör bulunamadı.");
    await del(related.map((blob) => blob.url));
  }

  async readSettings(code: string): Promise<DesktopSettings> {
    try {
      const { data } = await this.download(code, SETTINGS_FILE);
      return JSON.parse(data.toString("utf8")) as DesktopSettings;
    } catch (error) {
      if (error instanceof StorageNotFoundError) return EMPTY_SETTINGS;
      throw error;
    }
  }

  async saveSettings(code: string, settings: DesktopSettings): Promise<void> {
    await put(this.key(code, SETTINGS_FILE), JSON.stringify(settings), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
  }

  async getUsedBytes(code: string): Promise<number> {
    return (await this.all(code))
      .filter((blob) => !blob.pathname.endsWith(`/${SETTINGS_FILE}`) && !blob.pathname.endsWith(`/${MARKER}`))
      .reduce((sum, blob) => sum + blob.size, 0);
  }
}
