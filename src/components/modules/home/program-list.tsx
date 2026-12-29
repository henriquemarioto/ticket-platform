"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { EventPhoto } from "@/components/ui/event-photo";
import { Reveal } from "@/components/ui/reveal";

export interface ProgramItem {
  id: string;
  name: string;
  complement: string;
  bannerUrl: string | null;
  day: string;
  month: string;
  weekdayAndTime: string;
  place: string;
  price: string;
}

export function ProgramList({ items }: { items: ProgramItem[] }) {
  const [activeId, setActiveId] = useState(items[0].id);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
      <ol className="border-t border-line">
        {items.map((item) => (
          <li key={item.id} className="border-b border-line">
            <Reveal>
              <Link
                href={`/events/${item.id}`}
                onMouseEnter={() => setActiveId(item.id)}
                onFocus={() => setActiveId(item.id)}
                className="grid grid-cols-[3.25rem_minmax(0,1fr)_5rem] gap-x-4 py-6 md:grid-cols-[6rem_minmax(0,1fr)_7rem] md:gap-x-6 lg:grid-cols-[6rem_minmax(0,1fr)]"
              >
                <p className="display">
                  <span className="display-item block tabular-nums">{item.day}</span>
                  <span className="block text-lg md:text-2xl">{item.month}</span>
                </p>
                <div>
                  <h3 className="display display-item">
                    <span
                      className={cn(
                        "box-decoration-clone transition-colors duration-200 lg:-mx-2 lg:rounded-md lg:px-2",
                        item.id === activeId && "lg:bg-lilac"
                      )}
                    >
                      {item.name}
                    </span>
                  </h3>
                  {item.complement && <p className="mt-2 font-bold">{item.complement}</p>}
                  <div className="mt-3 flex flex-col gap-x-6 gap-y-1 xl:flex-row xl:items-baseline xl:justify-between">
                    <p className="text-muted">
                      {item.weekdayAndTime} · {item.place}
                    </p>
                    <p className="shrink-0 font-bold tabular-nums">{item.price}</p>
                  </div>
                </div>
                <div className="relative aspect-square self-start overflow-hidden rounded-block lg:hidden">
                  <EventPhoto src={item.bannerUrl} title={item.name} sizes="112px" fallbackClassName="hidden" />
                </div>
              </Link>
            </Reveal>
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="relative hidden lg:block">
        {/* Centro da área abaixo do menu (4rem): 50vh + 2rem - metade da altura da foto, que é 5/4 da largura da coluna. */}
        <div className="sticky top-[max(5rem,calc(50vh-11.75rem))] xl:top-[max(5rem,calc(50vh-14.25rem))]">
          <div className="tilt-plane relative aspect-4/5 overflow-hidden rounded-block bg-paper-dim">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "absolute inset-0 transition-opacity duration-200 ease-out",
                  item.id === activeId ? "opacity-100" : "opacity-0"
                )}
              >
                <EventPhoto src={item.bannerUrl} title={item.name} sizes="416px" className="tilt-photo" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
