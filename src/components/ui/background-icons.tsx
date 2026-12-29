"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const SPOT_RADIUS = 180;

const SURFACES = {
  ink: { color: "bg-paper", spot: "data-active:opacity-20" },
  forest: { color: "bg-paper", spot: "data-active:opacity-20" },
  lilac: { color: "bg-ink", spot: "data-active:opacity-12" },
  photo: { color: "bg-paper", spot: "data-active:opacity-12" },
};

const ANCHORS = {
  top: "[--icons-position:left_top]",
  bottom: "[--icons-position:left_bottom]",
};

interface BackgroundIconsProps {
  surface: keyof typeof SURFACES;
  anchor?: keyof typeof ANCHORS;
}

export function BackgroundIcons({ surface, anchor = "top" }: BackgroundIconsProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const { color, spot } = SURFACES[surface];

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const layer = spotRef.current;
    if (!wrapper || !layer) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function hide() {
      layer!.removeAttribute("data-active");
    }

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reducedMotion.matches) return;
      const { left, top, width, height } = wrapper!.getBoundingClientRect();
      const x = event.clientX - left;
      const y = event.clientY - top;
      // Fora do alcance nada é gravado, para não repintar slides e seções distantes.
      if (x < -SPOT_RADIUS || x > width + SPOT_RADIUS || y < -SPOT_RADIUS || y > height + SPOT_RADIUS) return hide();
      wrapper!.style.setProperty("--pointer-x", `${x}px`);
      wrapper!.style.setProperty("--pointer-y", `${y}px`);
      layer!.setAttribute("data-active", "");
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", hide);
      hide();
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      style={{ "--spot-radius": `${SPOT_RADIUS}px` } as React.CSSProperties}
      className={cn("pointer-events-none absolute inset-0", ANCHORS[anchor])}
    >
      <div className={cn("icon-pattern absolute inset-0 opacity-5", color)} />
      <div
        ref={spotRef}
        className={cn("icon-spotlight absolute inset-0 opacity-0 transition-opacity duration-200 ease-out", color, spot)}
      />
    </div>
  );
}
