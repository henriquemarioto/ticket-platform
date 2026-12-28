"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";

interface EventBuyBarProps {
  price: string;
  ticketsId: string;
}

/** Só no celular. Sai de cena enquanto a lista de ingressos está visível. */
export function EventBuyBar({ price, ticketsId }: EventBuyBarProps) {
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const tickets = document.getElementById(ticketsId);
    if (!tickets) return;
    const observer = new IntersectionObserver(([entry]) => setIsHidden(entry.isIntersecting), {
      rootMargin: "0px 0px -35% 0px",
    });
    observer.observe(tickets);
    return () => observer.disconnect();
  }, [ticketsId]);

  return (
    <div
      data-surface="ink"
      className={cn(
        "sticky bottom-0 z-30 bg-ink text-paper transition-[opacity,visibility] duration-200 ease-out lg:hidden",
        isHidden && "invisible opacity-0"
      )}
    >
      <div className="page-shell flex items-center justify-between gap-4 py-3">
        <p className="text-sm leading-tight text-muted-ink">
          a partir de
          <strong className="block text-xl leading-tight text-paper tabular-nums">{price}</strong>
        </p>
        <a href={`#${ticketsId}`} className={buttonClasses({ size: "lg", className: "px-6" })}>
          Comprar ingresso
        </a>
      </div>
    </div>
  );
}
