"use client";

import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Called once; the page then swaps in the portrait. */
  onError: () => void;
}

/** Catches 3D chunk, model and render errors so the rest of the page keeps working. */
export class AvatarErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D scene unavailable, showing portrait:", error instanceof Error ? error.message : error);
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
