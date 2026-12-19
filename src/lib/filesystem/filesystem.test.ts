import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalStorageProvider } from "@/lib/storage/local-provider";
import { getUploadQuotaError } from "./quota";
import { desktopCodeSchema, isAllowedDesktopCode, normalizePath, validateUploadFile } from "./paths";

let dataRoot = "";
let storage: LocalStorageProvider;

beforeEach(async () => {
  dataRoot = await mkdtemp(path.join(os.tmpdir(), "cloud-desk-test-"));
  process.env.CLOUD_DESK_DATA_DIR = dataRoot;
  storage = new LocalStorageProvider();
});

afterEach(async () => {
  await rm(dataRoot, { recursive: true, force: true });
  delete process.env.CLOUD_DESK_DATA_DIR;
});

describe("desktop file storage", () => {
  it("initializes separate desktop areas and persists settings", async () => {
    await storage.initialize("ALPHA123");
    await storage.initialize("BETA123");
    await storage.upload("ALPHA123", "Belgeler/notlar.txt", Buffer.from("gizli"), "text/plain");
    expect((await storage.list("BETA123", "Belgeler")).map((item) => item.name)).toEqual(["Merhaba.txt"]);
    await storage.saveSettings("ALPHA123", { theme: "light", wallpaper: "coast" });
    expect(await storage.readSettings("ALPHA123")).toEqual({ theme: "light", wallpaper: "coast" });
  });

  it("creates folders, renames, downloads, and deletes files", async () => {
    await storage.initialize("CLOUD42");
    await storage.createFolder("CLOUD42", "Belgeler/Projeler");
    await storage.upload("CLOUD42", "Belgeler/Projeler/draft.txt", Buffer.from("test"), "text/plain");
    await storage.rename("CLOUD42", "Belgeler/Projeler/draft.txt", "Belgeler/Projeler/final.txt");
    expect((await storage.download("CLOUD42", "Belgeler/Projeler/final.txt")).data.toString()).toBe("test");
    await storage.delete("CLOUD42", "Belgeler/Projeler/final.txt");
    await storage.deleteFolder("CLOUD42", "Belgeler/Projeler");
    expect((await storage.list("CLOUD42", "Belgeler")).map((item) => item.name)).toEqual(["Merhaba.txt"]);
  });

  it("initializes the same desktop repeatedly without overwriting the welcome file", async () => {
    await storage.initialize("AUDIT2026");
    const welcome = await storage.download("AUDIT2026", "Belgeler/Merhaba.txt");
    await storage.initialize("AUDIT2026");
    await storage.initialize("AUDIT2026");
    expect(await storage.list("AUDIT2026", "")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Masaüstü", kind: "folder" }),
        expect.objectContaining({ name: "Belgeler", kind: "folder" }),
        expect.objectContaining({ name: "Resimler", kind: "folder" }),
      ]),
    );
    expect((await storage.download("AUDIT2026", "Belgeler/Merhaba.txt")).data).toEqual(welcome.data);
  });
});

describe("filesystem validation", () => {
  it("allows only the configured demo desktop code", () => {
    expect(isAllowedDesktopCode("CLOUD2026")).toBe(true);
    expect(isAllowedDesktopCode("AUDIT2026")).toBe(false);
  });

  it("rejects traversal and normalizes desktop codes", () => {
    expect(desktopCodeSchema.parse("cloud2026")).toBe("CLOUD2026");
    expect(desktopCodeSchema.safeParse("bad-code").success).toBe(false);
    expect(() => normalizePath("../secret.txt")).toThrow();
    expect(() => normalizePath("Belgeler\\secret.txt")).toThrow();
  });

  it("accepts allowed MIME types and rejects mismatched or unsupported uploads", () => {
    expect(() => validateUploadFile("notlar.txt", "text/plain")).not.toThrow();
    expect(() => validateUploadFile("resim.png", "image/png")).not.toThrow();
    expect(() => validateUploadFile("belge.pdf", "application/pdf")).not.toThrow();
    expect(() => validateUploadFile("dosya.exe", "application/octet-stream")).toThrow();
    expect(() => validateUploadFile("yanlis.txt", "image/png")).toThrow();
  });

  it("enforces individual and aggregate upload limits including overwrite", () => {
    expect(getUploadQuotaError(3 * 1024 * 1024, 17 * 1024 * 1024)).toBeNull();
    expect(getUploadQuotaError(3 * 1024 * 1024 + 1, 0)).toMatch("3 MB");
    expect(getUploadQuotaError(2 * 1024 * 1024, 19 * 1024 * 1024)).toMatch("20 MB");
    expect(getUploadQuotaError(2 * 1024 * 1024, 19 * 1024 * 1024, 2 * 1024 * 1024)).toBeNull();
  });
});
