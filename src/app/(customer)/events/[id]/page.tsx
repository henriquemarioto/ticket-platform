import Image from "next/image";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { getPublicEvent } from "@/services/event.service";
import { ServiceError } from "@/services/errors";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import { formatShortDateRange, getBrasiliaDateKey, getEventDateParts } from "@/lib/utils/date-formatters";
import { getEventCategoryLabel } from "@/lib/constants/event-categories";
import { isAllowedImageUrl } from "@/lib/constants/image-hosts";
import { Badge } from "@/components/ui/badge";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { buttonClasses } from "@/components/ui/button";
import { EventPhoto } from "@/components/ui/event-photo";
import { EventBuyBar } from "@/components/modules/events/event-buy-bar";
import { SectorItem } from "@/components/modules/events/SectorItem";
import { formatEventMoment, splitTitle } from "@/components/modules/home/format";

type Params = Promise<{ id: string }>;

const TICKETS_ID = "ingressos";

const isSameDay = (a: Date, b: Date) => getBrasiliaDateKey(a) === getBrasiliaDateKey(b);

const formatMomentRelativeTo = (date: Date, reference: Date) =>
  isSameDay(date, reference) ? getEventDateParts(date).time : formatEventMoment(date);

export default async function EventDetailsPage({ params }: { params: Params }) {
  const { id } = await params;

  const [event, session] = await Promise.all([
    getPublicEvent(id).catch((error: unknown) => {
      if (error instanceof ServiceError && error.statusCode === 404) notFound();
      throw error;
    }),
    getSession(),
  ]);

  const isOnSale = event.status === "PUBLISHED" && event.eventDate > new Date();
  const { name, complement } = splitTitle(event.title);
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  const availablePrices = event.sectors
    .filter((sector) => sector.availableCapacity > 0)
    .map((sector) => sector.price);
  const address = [
    event.street && `${event.street}, ${event.number || "S/N"}`,
    event.neighborhood,
    event.city,
  ].filter(Boolean);

  return (
    <>
      <section data-surface="ink" className="relative overflow-clip bg-ink pb-20 pt-4 text-paper lg:pb-16 lg:pt-8">
        {event.bannerUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-10 mask-t-from-[calc(100%-10rem)]"
          >
            <Image
              src={event.bannerUrl}
              alt=""
              fill
              sizes="256px"
              unoptimized={!isAllowedImageUrl(event.bannerUrl)}
              className="scale-125 object-cover blur-3xl"
            />
          </div>
        )}
        <BackgroundIcons surface={event.bannerUrl ? "photo" : "ink"} />
        <div
          className={cn(
            "page-shell relative hero-poster @container",
            name.length > 24 ? "hero-poster-xlong" : "hero-poster-long"
          )}
          style={{ "--longest-word": longestWord } as React.CSSProperties}
        >
          <div
            className={cn(
              "relative h-[clamp(15rem,50svh,34rem)] overflow-hidden rounded-block bg-ink-raised",
              event.bannerUrl && "photo-fade"
            )}
          >
            <EventPhoto
              src={event.bannerUrl}
              title={event.title}
              sizes="(min-width: 1320px) 1240px, 100vw"
              fallbackClassName="hidden"
              preload
            />
            {event.bannerUrl && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink/70 to-transparent"
              />
            )}
            <div className="absolute left-3 top-3 flex gap-1.5">
              <Badge className="bg-paper">{getEventCategoryLabel(event.category)}</Badge>
              {event.isAdult && <Badge className="bg-ink text-paper">18 anos</Badge>}
            </div>
          </div>

          <h1
            className={cn(
              "relative px-3 md:px-8 lg:px-12",
              event.bannerUrl ? "mt-[calc(var(--name-size)*-0.8)]" : "mt-6 lg:mt-10"
            )}
          >
            <span className="block text-balance text-(length:--name-size) leading-[0.98]">{name}</span>
            {complement && (
              <>
                <span className="sr-only">: </span>
                <span className="display-section mt-3 block text-lilac">{complement}</span>
              </>
            )}
          </h1>

          <dl className="mt-8 grid gap-x-10 gap-y-5 px-3 text-lg leading-snug sm:grid-cols-2 md:px-8 lg:mr-[29rem] lg:px-12">
            <div>
              <dt className="text-sm">Data</dt>
              <dd className="font-bold tabular-nums">
                {formatShortDateRange(event.eventDate, event.endDate)}
              </dd>
            </div>
            <div>
              <dt className="text-sm">Abertura dos portões</dt>
              <dd className="font-bold tabular-nums">
                {formatMomentRelativeTo(event.entryStartTime, event.eventDate)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm">Local</dt>
              <dd className="font-bold">
                {event.locationName}, {event.city}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="page-shell grid gap-16 pb-16 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pb-28">
        <section
          id={TICKETS_ID}
          aria-labelledby="ingressos-titulo"
          data-surface="lilac"
          className="relative -mt-10 self-start rounded-block bg-lilac px-5 py-8 text-ink md:px-8 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:-mt-32"
        >
          <h2 id="ingressos-titulo" className="display-section">
            Ingressos
          </h2>
          {!isOnSale && (
            <p role="status" className="mt-4 font-bold">
              As vendas deste evento estão encerradas.
            </p>
          )}
          {isOnSale && event.sectors.length === 0 && (
            <p className="mt-4">As vendas ainda não abriram. Volte em breve.</p>
          )}
          <div className="mt-4 divide-y divide-ink">
            {event.sectors.map((sector) => (
              <SectorItem
                key={sector.id}
                sector={sector}
                eventId={event.id}
                currentUserRole={session?.role || null}
                isOnSale={isOnSale}
              />
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-16 lg:col-start-1 lg:row-start-1 lg:pt-20">
          <section aria-labelledby="sobre">
            <h2 id="sobre" className="display-section">
              Sobre o evento
            </h2>
            <p className="mt-5 max-w-[65ch] whitespace-pre-line">{event.description}</p>
            <p className="mt-5 text-muted">Realização: {event.organizer.name}</p>
          </section>

          <section aria-labelledby="como-chegar">
            <h2 id="como-chegar" className="display-section">
              Como chegar
            </h2>
            <p className="mt-5 text-lg font-bold">{event.locationName}</p>
            <p className="text-muted">{address.join(" · ")}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.locationName}, ${event.street || ""} ${event.number || ""}, ${event.neighborhood || ""}, ${event.city}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "outline", className: "mt-6" })}
            >
              <MapPin className="size-4" aria-hidden="true" />
              Abrir no Google Maps
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          </section>
        </div>
      </div>

      {isOnSale && availablePrices.length > 0 && (
        <EventBuyBar price={formatCurrency(Math.min(...availablePrices))} ticketsId={TICKETS_ID} />
      )}
    </>
  );
}
