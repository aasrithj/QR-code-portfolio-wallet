import { afterEach, describe, expect, it, vi } from "vitest";
import { needsMotionPermission, requestMotionPermission } from "@/lib/motion-permission";
import { copyText, shareOrCopy } from "@/lib/share";

afterEach(() => vi.unstubAllGlobals());

const DATA = { title: "t", text: "x", url: "https://aasrithjangala.xyz/?utm_source=wallet_qr" };
const named = (name: string) => Object.assign(new Error(name), { name });

function stubDocument(dialogOpen: boolean, copied = true) {
  const textarea = { style: {}, focus: vi.fn(), setSelectionRange: vi.fn(), remove: vi.fn() };
  const dialog = { appendChild: vi.fn() };
  const body = { appendChild: vi.fn() };
  vi.stubGlobal("document", {
    querySelector: () => (dialogOpen ? dialog : null),
    body,
    createElement: () => textarea,
    execCommand: () => copied,
  });
  return { textarea, dialog, body };
}

describe("shareOrCopy", () => {
  it("uses the native share sheet when available", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    expect(await shareOrCopy(DATA)).toBe("shared");
    expect(share).toHaveBeenCalledWith(DATA);
  });

  it("does not copy when the user cancels", async () => {
    const writeText = vi.fn();
    vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(named("AbortError")), clipboard: { writeText } });
    expect(await shareOrCopy(DATA)).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it.each([["is missing", undefined], ["is refused", vi.fn().mockRejectedValue(named("NotAllowedError"))]])(
    "copies the link when sharing %s",
    async (_name, share) => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal("navigator", { share, clipboard: { writeText } });
      expect(await shareOrCopy(DATA)).toBe("copied");
      expect(writeText).toHaveBeenCalledWith(DATA.url);
    },
  );
});

describe("copyText fallback", () => {
  it("puts the textarea inside an open dialog, where it can be focused", async () => {
    vi.stubGlobal("navigator", {});
    const { dialog, body, textarea } = stubDocument(true);
    expect(await copyText("abc")).toBe(true);
    expect(dialog.appendChild).toHaveBeenCalledWith(textarea);
    expect(body.appendChild).not.toHaveBeenCalled();
    expect(textarea.remove).toHaveBeenCalled();
  });

  it("reports failure", async () => {
    vi.stubGlobal("navigator", {});
    stubDocument(false, false);
    expect(await copyText("abc")).toBe(false);
  });
});

describe("motion permission", () => {
  const stub = (ctor: object) => vi.stubGlobal("window", { DeviceOrientationEvent: ctor });

  it("needs a prompt only where iOS exposes requestPermission", async () => {
    stub({});
    expect(needsMotionPermission()).toBe(false);
    expect(await requestMotionPermission()).toBe(true);
    stub({ requestPermission: async () => "granted" });
    expect(needsMotionPermission()).toBe(true);
    expect(await requestMotionPermission()).toBe(true);
  });

  it("treats denied and dismissed as not allowed", async () => {
    stub({ requestPermission: async () => "denied" });
    expect(await requestMotionPermission()).toBe(false);
    stub({ requestPermission: async () => Promise.reject(named("NotAllowedError")) });
    expect(await requestMotionPermission()).toBe(false);
  });
});
