import { describe, expect, it } from "vitest";
import { calculate } from "@/apps/calculator/math";
import { formatJson } from "@/apps/json-formatter/format";
import { generatePassword } from "@/apps/password-generator/password";
import { createQrDataUrl } from "@/apps/qr-generator/create-qr";
import { mergePdfs } from "@/apps/pdf-merger/merge-pdfs";
import { PDFDocument } from "pdf-lib";
import { apps, coreApps, getApp } from "@/config/apps";

describe("Cloud Desk client tools", () => {
  it("registers at least six applications plus the core desktop applications", () => {
    expect(apps.length).toBeGreaterThanOrEqual(6);
    expect(coreApps.map((app) => app.id)).toEqual(["explorer", "task-manager", "settings"]);
    expect(getApp("pdf")?.title).toBe("PDF Birleştirici");
  });
  it("calculates decimal operations and handles division by zero", () => {
    expect(calculate(1.25, "+", 2.5)).toBe(3.75);
    expect(calculate(8, "÷", 0)).toBeNaN();
  });

  it("formats JSON and rejects invalid input", () => {
    expect(formatJson('{"ready":true}')).toBe('{\n  "ready": true\n}');
    expect(formatJson('{"ready":true}', true)).toBe('{"ready":true}');
    expect(() => formatJson("{not json}")).toThrow();
  });

  it("creates passwords using only the selected character sets", () => {
    const password = generatePassword(32, ["number"]);
    expect(password).toMatch(/^[23456789]{32}$/);
    expect(() => generatePassword(12, [])).toThrow();
  });

  it("generates a PNG QR code data URL", async () => {
    await expect(createQrDataUrl("https://example.com")).resolves.toMatch(/^data:image\/png;base64,/);
  });

  it("merges real PDF page data in input order", async () => {
    const sourceA = await PDFDocument.create();
    sourceA.addPage([200, 300]);
    const sourceB = await PDFDocument.create();
    sourceB.addPage([400, 500]);
    const result = await mergePdfs([await sourceA.save(), await sourceB.save()]);
    const merged = await PDFDocument.load(result);
    expect(merged.getPageCount()).toBe(2);
    expect(merged.getPage(0).getWidth()).toBe(200);
    expect(merged.getPage(1).getWidth()).toBe(400);
  });
});
