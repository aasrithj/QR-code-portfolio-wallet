"use client";

import { Component, type ReactNode } from "react";
import { AvatarFallback } from "./AvatarFallback";

interface State {
  failed: boolean;
}

/** Catches GLB load and render errors and swaps in the static portrait. */
export class AvatarErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D avatar unavailable, showing fallback:", error instanceof Error ? error.message : error);
  }

  render() {
    return this.state.failed ? <AvatarFallback reason="error" /> : this.props.children;
  }
}
