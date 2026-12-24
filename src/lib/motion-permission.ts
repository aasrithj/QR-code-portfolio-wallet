type OrientationCtor = { requestPermission?: () => Promise<"granted" | "denied"> };

function orientationCtor(): OrientationCtor | null {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return null;
  return window.DeviceOrientationEvent as unknown as OrientationCtor;
}

/** True on iOS 13+, where motion events need an explicit grant. */
export function needsMotionPermission(): boolean {
  return typeof orientationCtor()?.requestPermission === "function";
}

/** Must be called synchronously from a tap. Resolves to whether motion events may be used. */
export async function requestMotionPermission(): Promise<boolean> {
  const ctor = orientationCtor();
  if (!ctor) return false;
  if (typeof ctor.requestPermission !== "function") return true;
  try {
    return (await ctor.requestPermission()) === "granted";
  } catch {
    return false; // dismissed, or not a user gesture: pointer tracking still works
  }
}
