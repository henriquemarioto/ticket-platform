import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EventPhoto } from "@/components/ui/event-photo";
import { Tilt } from "@/components/ui/tilt";
import { formatCurrency } from "@/lib/utils/currency";
import { formatShortDateRange } from "@/lib/utils/date-formatters";
import { getEventCategoryLabel } from "@/lib/constants/event-categories";

interface EventCardProps {
  id: string;
  title: string;
  eventDate: Date | string;
  endDate?: Date | string | null;
  locationName: string;
  city: string;
  bannerUrl: string | null;
  /** Nulo quando o evento ainda não tem setores. */
  minPrice: number | null;
  category: string;
  isAdult?: boolean;
}

export function EventCard({
  id,
  title,
  eventDate,
  endDate,
  locationName,
  city,
  bannerUrl,
  minPrice,
  category,
  isAdult,
}: EventCardProps) {
  const price = minPrice === null ? "Ingressos em breve" : `a partir de ${formatCurrency(minPrice)}`;

  return (
    <Tilt className="h-full">
      <article className="group tilt-plane relative flex h-full flex-col">
        <div className="pointer-events-none relative transform-3d">
          <div className="relative aspect-4/3 overflow-hidden rounded-block bg-paper-dim">
            <EventPhoto
              src={bannerUrl}
              title={title}
              sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
              className="tilt-photo"
            />
          </div>
          <div className="tilt-near absolute left-3 top-3 flex gap-1.5">
            <Badge className="bg-paper">{getEventCategoryLabel(category)}</Badge>
            {isAdult && <Badge className="bg-ink text-paper">18 anos</Badge>}
          </div>
        </div>
        <h3 className="display mt-4 text-2xl leading-none">
          <Link href={`/events/${id}`} className="after:absolute after:inset-0">
            <span className="tilt-mid block decoration-2 underline-offset-4 group-hover:underline">{title}</span>
          </Link>
        </h3>
        <p className="mt-2 text-sm text-muted">
          {formatShortDateRange(eventDate, endDate)}
          <br />
          {locationName}, {city}
        </p>
        <p className="mt-2 font-bold tabular-nums">{price}</p>
      </article>
    </Tilt>
  );
}
