import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EventPhoto } from "@/components/ui/event-photo";
import { Tilt } from "@/components/ui/tilt";
import { splitTitle } from "@/components/modules/home/format";
import { getEventCategoryLabel } from "@/lib/constants/event-categories";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import { getEventDateParts } from "@/lib/utils/date-formatters";
import type { PosterSize } from "./event-groups";

const LARGE_IMAGE = "(min-width: 1024px) 820px, 100vw";

const IMAGE_SIZES: Record<PosterSize, string> = {
  regular: "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw",
  wide: LARGE_IMAGE,
  feature: LARGE_IMAGE,
  full: "(min-width: 1240px) 1160px, 100vw",
};

interface EventCardProps {
  id: string;
  title: string;
  eventDate: Date | string;
  locationName: string;
  city: string;
  bannerUrl: string | null;
  /** Nulo quando o evento ainda não tem setores. */
  minPrice: number | null;
  isSoldOut?: boolean;
  category: string;
  isAdult?: boolean;
  size?: PosterSize;
}

function getPriceLabel(minPrice: number | null, isSoldOut?: boolean) {
  if (minPrice === null) return "Ingressos em breve";
  return isSoldOut ? "Esgotado" : `a partir de ${formatCurrency(minPrice)}`;
}

export function EventCard({
  id,
  title,
  eventDate,
  locationName,
  city,
  bannerUrl,
  minPrice,
  isSoldOut,
  category,
  isAdult,
  size = "regular",
}: EventCardProps) {
  const { name, complement } = splitTitle(title);
  const { day, month, weekday, time } = getEventDateParts(eventDate);
  const isLarge = size !== "regular";

  return (
    <Tilt className={cn("h-full", isLarge && "[--tilt-angle:4deg] [--tilt-zoom:0.02]")}>
      <article className="group tilt-plane relative z-0 flex h-full flex-col justify-between rounded-block text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(color:--focus-color)">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-block bg-ink">
          <EventPhoto
            src={bannerUrl}
            title={title}
            sizes={IMAGE_SIZES[size]}
            className="tilt-photo"
            fallbackClassName="hidden"
          />
        </div>
        <div className="tilt-near pointer-events-none z-20 flex items-start justify-between gap-3 p-4">
          <p className="display min-w-16 rounded-field bg-lilac px-3 py-2 text-center text-ink transition-colors duration-200 group-hover:bg-lime">
            <span className="block text-[2.5rem] leading-[0.9] tabular-nums">{day}</span> {month}
          </p>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge className="bg-paper">{getEventCategoryLabel(category)}</Badge>
            {isAdult && <Badge className="bg-ink text-paper">18 anos</Badge>}
          </div>
        </div>
        {/* Sem position: o ::after do link precisa ter o artigo como referência para cobrir o cartaz todo. */}
        <div className={cn("poster-scrim pointer-events-none z-10 rounded-b-block px-4 pb-4", isLarge && "lg:px-6 lg:pb-6")}>
          <h3>
            <Link href={`/events/${id}`} className="pointer-events-auto outline-none after:absolute after:inset-0">
              <span
                className={cn(
                  "display tilt-mid block wrap-break-word",
                  isLarge ? "text-[clamp(1.875rem,4.5vw,3.5rem)]" : "text-3xl leading-[0.95]"
                )}
              >
                {name}
              </span>
              {complement && (
                <>
                  <span className="sr-only">: </span>
                  <span className="mt-1 block font-bold leading-snug">{complement}</span>
                </>
              )}
            </Link>
          </h3>
          <p className="mt-2 text-sm">
            {weekday}, {time} · {locationName}, {city}
          </p>
          <p className="mt-1 font-bold tabular-nums">{getPriceLabel(minPrice, isSoldOut)}</p>
        </div>
      </article>
    </Tilt>
  );
}
