"use client";

import type { PointerEvent, ReactNode } from "react";

type TiltArea = Pick<DOMRect, "left" | "top" | "width" | "height">;

export function applyTilt(element: HTMLElement, area: TiltArea, { pointerType, clientX, clientY }: PointerEvent) {
  if (pointerType !== "mouse") return;
  element.style.setProperty("--tilt-x", String(((clientX - area.left) / area.width) * 2 - 1));
  element.style.setProperty("--tilt-y", String(((clientY - area.top) / area.height) * 2 - 1));
  element.style.setProperty("--tilt-depth", "1");
}

export function resetTilt(element: HTMLElement) {
  element.style.removeProperty("--tilt-x");
  element.style.removeProperty("--tilt-y");
  element.style.removeProperty("--tilt-depth");
}

export function Tilt({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={className}
      onPointerMove={(event) => {
        const { left, width, top, bottom } = event.currentTarget.getBoundingClientRect();
        const visibleTop = Math.max(top, 0);
        const height = Math.min(bottom, window.innerHeight) - visibleTop;
        applyTilt(event.currentTarget, { left, width, top: visibleTop, height }, event);
      }}
      onPointerLeave={(event) => resetTilt(event.currentTarget)}
    >
      {children}
    </div>
  );
}
