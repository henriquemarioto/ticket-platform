import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";
import { EventPhoto } from "@/components/ui/event-photo";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { formatEventMoment, getAvailability, splitTitle } from "./format";

function posterSize(name: string) {
  if (name.length > 44) return "hero-poster-xlong";
  if (name.length > 24) return "hero-poster-long";
}

const CTA_LABELS = {
  available: "Comprar ingresso",
  "sold-out": "Esgotado: ver evento",
  soon: "Em breve: ver evento",
};

/** Uma composição por posição no carrossel; vizinhas (e a última com a primeira) não se repetem. */
const SHAPE_SETS: React.ComponentProps<typeof GraphicShape>[][] = [
  [
    { shape: "d", tone: "lilac", className: "-left-4 top-8 w-24 md:-left-7 md:top-14 md:w-44 lg:w-52" },
    { shape: "hook", tone: "cobalt", className: "-right-4 top-28 w-20 md:-right-7 md:w-36 lg:top-32 lg:w-44" },
  ],
  [
    { shape: "d", tone: "cobalt", className: "right-[10%] top-6 w-28 rotate-90 md:top-10 md:w-48 lg:w-60" },
    { shape: "hook", tone: "smoke", className: "-left-4 top-28 w-20 rotate-180 md:-left-7 md:w-36 lg:top-32 lg:w-40" },
  ],
  [
    { shape: "hook", tone: "lilac", className: "-left-4 top-10 w-28 rotate-180 md:-left-7 md:top-16 md:w-48 lg:w-60" },
    { shape: "d", tone: "cobalt", className: "-right-4 top-28 w-20 rotate-180 md:-right-7 md:w-32 lg:top-36 lg:w-40" },
  ],
  [
    { shape: "d", tone: "lilac", className: "left-[12%] top-4 w-24 rotate-90 md:top-8 md:w-40 lg:w-52" },
    { shape: "hook", tone: "smoke", className: "-right-4 top-24 w-24 md:-right-7 md:w-40 lg:top-28 lg:w-48" },
  ],
  [
    { shape: "hook", tone: "lilac", className: "right-[14%] top-4 w-24 -rotate-90 md:top-8 md:w-44 lg:w-56" },
    { shape: "d", tone: "smoke", className: "-left-4 top-24 w-20 md:-left-7 md:top-28 md:w-36 lg:w-44" },
  ],
];

interface HomeHeroProps {
  event: {
    id: string;
    title: string;
    bannerUrl: string | null;
    eventDate: Date;
    locationName: string;
    city: string;
    isAdult: boolean;
  };
  availability: ReturnType<typeof getAvailability>;
  position: number;
}

/** A altura mínima desconta 12rem da tela: 4rem do cabeçalho e 8rem do bloco lilás, que fica visível embaixo. */
export function HomeHero({ event, availability, position }: HomeHeroProps) {
  const { name, complement } = splitTitle(event.title);
  const hasPhoto = Boolean(event.bannerUrl);
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));

  return (
    <section data-surface="ink" className="relative row-span-2 flex min-h-[clamp(26rem,calc(100svh-12rem),56rem)] flex-col overflow-clip bg-ink pb-[calc(1rem+var(--controls-height))] text-paper lg:pb-8">
      <BackgroundIcons surface="ink" anchor="bottom" />
      <div
        className={cn("page-shell hero-poster @container relative flex flex-1 flex-col", posterSize(name), !hasPhoto && "hero-poster-contained")}
        style={{ "--longest-word": longestWord } as React.CSSProperties}
      >
        <div className="relative min-h-52 flex-1">
          <div className={cn(
              "tilt-plane absolute inset-0 overflow-clip rounded-block bg-ink-raised [--tilt-angle:4deg] [--tilt-zoom:0.02] [--tilt-perspective:1600px]",
              hasPhoto && "photo-fade"
            )}>
            <EventPhoto
              src={event.bannerUrl}
              title={event.title}
              sizes="(min-width: 1320px) 1240px, 100vw"
              preload={position === 0}
              loading={position === 0 ? undefined : "eager"}
              className="tilt-photo"
              fallbackClassName="hidden"
            />
          </div>
          {SHAPE_SETS[position % SHAPE_SETS.length].map(({ shape, tone, className }) => (
            <GraphicShape
              key={shape}
              shape={shape}
              tone={!hasPhoto && tone === "lilac" ? "smoke" : tone}
              className={cn("tilt-mid z-10 [--tilt-shift:10px]", className)}
            />
          ))}
          <h2
            className={cn(
              "hero-name absolute inset-x-0 px-3 md:px-8 lg:px-12",
              hasPhoto ? "hero-scrim" : "pb-6 text-ink"
            )}
          >
            <span className="tilt-mid relative z-20 block text-balance [--tilt-shift:-5px]">
              {name.split(/(\S*-\S*)/).map((part, index) =>
                part.includes("-") ? (
                  <span key={index} className="whitespace-nowrap">
                    {part}
                  </span>
                ) : (
                  part
                )
              )}
            </span>
            {complement && <span className="sr-only">: {complement}</span>}
          </h2>
        </div>
        <div className="hero-details flex flex-col gap-4 md:gap-6 px-3 md:flex-row md:items-end md:justify-between md:px-8 lg:px-12">
          <div>
            {complement && (
              <p aria-hidden="true" className="display display-section mb-4 text-lilac">
                {complement}
              </p>
            )}
            <p className="text-lg leading-snug lg:max-w-80 xl:max-w-md">
              <strong className="block tabular-nums">{formatEventMoment(event.eventDate)}</strong>
              {event.locationName}, {event.city}
              {event.isAdult && " · 18 anos"}
            </p>
          </div>
          <Link
            href={`/events/${event.id}`}
            className={buttonClasses({
              size: "lg",
              variant: availability === "available" ? "primary" : "outline",
              className: availability === "available" ? "shrink-0" : "shrink-0 bg-ink",
            })}
          >
            {CTA_LABELS[availability]}
          </Link>
        </div>
      </div>
    </section>
  );
}
