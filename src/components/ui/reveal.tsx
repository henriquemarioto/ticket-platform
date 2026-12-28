"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface RevealProps {
  className?: string;
  delay?: number;
  children: ReactNode;
}

export function Reveal({ className, delay = 0, children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Só anima o que entra por baixo: o que já está visível ou acima nunca é escondido.
    let isFirstCheck = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (isFirstCheck) {
        isFirstCheck = false;
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) observer.disconnect();
        return;
      }
      if (!entry.isIntersecting) return;
      observer.disconnect();
      element.animate(
        [
          { opacity: 0, transform: "translateY(32px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 500, delay, easing: "ease-out", fill: "backwards" }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
