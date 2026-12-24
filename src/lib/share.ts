/** Copies text, falling back to execCommand where the async clipboard is missing or blocked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Everything outside an open modal <dialog> is inert, so the textarea must live inside it.
    const host = document.querySelector("dialog[open]") ?? document.body;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.readOnly = true; // no iOS keyboard
    ta.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px"; // 16px stops iOS zooming
    host.appendChild(ta);
    try {
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(0, text.length); // select() alone is unreliable on iOS
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
}

export type ShareResult = "shared" | "cancelled" | "copied" | "failed";

/** Opens the native share sheet, or copies the link where sharing is unavailable or refused. */
export async function shareOrCopy(data: { title: string; text: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      if ((e as Error | undefined)?.name === "AbortError") return "cancelled";
    }
  }
  return (await copyText(data.url)) ? "copied" : "failed";
}
