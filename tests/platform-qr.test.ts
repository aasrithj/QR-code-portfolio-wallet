import { describe, expect, it } from "vitest";
import { detectPlatform, walletOrder } from "@/lib/platform";
import { isQrFormat, qrPng, qrSvg } from "@/lib/qr";

const UA = {
  iphoneSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1",
  ipadOS: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36",
  macChrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
};

describe("detectPlatform", () => {
  it("detects iOS (Safari, Chrome, iPadOS)", () => {
    expect(detectPlatform(UA.iphoneSafari)).toBe("ios");
    expect(detectPlatform(UA.iphoneChrome)).toBe("ios");
    expect(detectPlatform(UA.ipadOS, 5)).toBe("ios");
  });
  it("detects Android", () => expect(detectPlatform(UA.android)).toBe("android"));
  it("treats desktop and unknown as desktop", () => {
    expect(detectPlatform(UA.macChrome, 0)).toBe("desktop");
    expect(detectPlatform(UA.windows)).toBe("desktop");
    expect(detectPlatform("")).toBe("desktop");
  });
});

describe("walletOrder", () => {
  it("puts Apple first on iOS, Google first on Android, and always includes both", () => {
    expect(walletOrder("ios")).toEqual(["apple", "google"]);
    expect(walletOrder("android")).toEqual(["google", "apple"]);
    expect(walletOrder("desktop")).toEqual(["apple", "google"]);
  });
});

describe("qr", () => {
  it("validates formats", () => {
    expect(isQrFormat("png")).toBe(true);
    expect(isQrFormat("svg")).toBe(true);
    expect(isQrFormat("gif")).toBe(false);
  });
  it("renders a black-on-white SVG", async () => {
    const svg = await qrSvg("https://aasrithjangala.xyz");
    expect(svg).toContain("<svg");
    expect(svg).toContain("#000000");
    expect(svg).toContain("#ffffff");
  });
  it("renders a PNG", async () => {
    const png = await qrPng("https://aasrithjangala.xyz");
    expect(png.subarray(1, 4).toString()).toBe("PNG");
  });
});
