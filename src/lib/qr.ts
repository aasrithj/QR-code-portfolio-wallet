import QRCode, { type QRCodeToStringOptions } from "qrcode";

/** High-contrast black-on-white with medium error correction and a quiet zone. */
const BASE = {
  errorCorrectionLevel: "M",
  margin: 2,
  color: { dark: "#000000", light: "#ffffff" },
} as const;

export type QrFormat = "png" | "svg";
export const isQrFormat = (v: unknown): v is QrFormat => v === "png" || v === "svg";

export function qrSvg(text: string): Promise<string> {
  const opts: QRCodeToStringOptions = { ...BASE, type: "svg" };
  return QRCode.toString(text, opts);
}

/** Data URL for in-browser rendering (works in both browser and Node). */
export function qrDataUrl(text: string, width = 512): Promise<string> {
  return QRCode.toDataURL(text, { ...BASE, width });
}

/** PNG buffer. Server only (QRCode.toBuffer is not in the browser build). */
export function qrPng(text: string, width = 1024): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...BASE, type: "png", width });
}
