import QRCode from "qrcode";

export function createQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { width: 240, margin: 2, color: { dark: "#10213f", light: "#ffffff" } });
}
