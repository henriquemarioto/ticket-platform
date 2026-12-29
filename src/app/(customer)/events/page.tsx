import Link from "next/link";
import { listPublicEvents } from "@/services/event.service";
import { getEventCategoryPluralLabel } from "@/lib/constants/event-categories";
import { eventFiltersSchema } from "@/lib/validations/events";
import { cn } from "@/lib/utils";
import { EventSearchBar } from "@/components/modules/events/event-search-bar";
import { CategoryPills } from "@/components/modules/events/category-pills";
import { EventCard } from "@/components/modules/events/event-card";
import { getPosterSize, groupByMonth, type PosterSize } from "@/components/modules/events/event-groups";
import { AdvancedFiltersDrawer } from "@/components/modules/events/advanced-filters-drawer";
import { ActiveFilterChips } from "@/components/modules/events/active-filter-chips";
import { getAvailability } from "@/components/modules/home/format";
import { buttonClasses } from "@/components/ui/button";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";
import { BackgroundIcons } from "@/components/ui/background-icons";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const GRID_SPANS: Record<PosterSize, string> = {
  feature: "lg:col-span-2 lg:row-span-2",
  wide: "lg:col-span-2",
  full: "lg:col-span-3",
  regular: "",
};

const formatCount = (count: number) => (count === 1 ? "1 evento" : `${count} eventos`);

export default async function EventsCatalogPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = Object.fromEntries(
    Object.entries(await searchParams).filter(([, value]) => typeof value === "string" && value !== "")
  );
  const filters = eventFiltersSchema.safeParse(params);
  const events = await listPublicEvents(filters.success ? filters.data : {});

  return (
    <>
      <header data-surface="ink" className="relative overflow-clip bg-ink text-paper">
        <BackgroundIcons surface="ink" />
        <GraphicShape shape="d" tone="cobalt" className="right-[3%] top-0 w-32 rotate-90 max-md:hidden lg:w-48" />
        <GraphicShape shape="hook" tone="cobalt" className="-right-3 top-3 w-14 md:hidden" />
        <div className="page-shell relative pb-24 pt-20 lg:pb-28 lg:pt-28">
          <h1 className="text-[min(clamp(4rem,14vw,11rem),19vw)] leading-[0.9]">
            {(filters.success && getEventCategoryPluralLabel(filters.data.category)) || "Eventos"}
          </h1>
          <p role="status" className="mt-3 text-lg tabular-nums">
            {formatCount(events.length)} {events.length === 1 ? "encontrado" : "encontrados"}
          </p>
        </div>
      </header>

      <div data-surface="lilac" className="page-shell relative -mt-16 rounded-block bg-lilac p-5 text-ink md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex w-full items-end gap-2 lg:max-w-md">
            <EventSearchBar />
            <AdvancedFiltersDrawer />
          </div>
          <CategoryPills />
        </div>
        <ActiveFilterChips />
      </div>

      <div className="page-shell pb-16 pt-12 lg:pb-28 lg:pt-20">
        {!filters.success && (
          <p role="alert" className="mb-10 font-medium text-danger">
            Alguns filtros são inválidos, então mostramos todos os eventos. Revise os valores e tente de novo.
          </p>
        )}

        {events.length > 0 ? (
          <div className="flex flex-col gap-16 lg:gap-28">
            {groupByMonth(events).map(({ key, label, events: monthEvents }) => (
              <section key={key} aria-labelledby={`mes-${key}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-ink pt-4">
                  <h2 id={`mes-${key}`} className="text-[clamp(2.5rem,7vw,6rem)]">
                    {label}
                  </h2>
                  <p className="font-bold tabular-nums">{formatCount(monthEvents.length)}</p>
                </div>
                <div className="mt-6 grid auto-rows-[minmax(20rem,auto)] gap-4 sm:auto-rows-[minmax(22rem,auto)] sm:grid-cols-2 lg:mt-8 lg:grid-cols-3 lg:gap-6">
                  {monthEvents.map((event, index) => {
                    const size = getPosterSize(index, monthEvents.length);
                    const fillsTabletRow = index === 0 && monthEvents.length % 2 === 1;
                    return (
                      <Reveal
                        key={event.id}
                        className={cn("min-w-0", fillsTabletRow && "sm:col-span-2", GRID_SPANS[size])}
                        delay={(index % 3) * 70}
                      >
                        <EventCard
                          id={event.id}
                          title={event.title}
                          eventDate={event.eventDate}
                          locationName={event.locationName}
                          city={event.city}
                          bannerUrl={event.bannerUrl}
                          minPrice={event.sectors.length > 0 ? event.minPrice : null}
                          isSoldOut={getAvailability(event.sectors) === "sold-out"}
                          category={event.category}
                          isAdult={event.isAdult}
                          size={size}
                        />
                      </Reveal>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="border-t border-line py-16 lg:py-24">
            <p className="display display-section">Nenhum evento encontrado</p>
            <p className="mt-4 max-w-md text-muted">
              Nenhum evento combina com essa busca. Tente outro termo ou veja a programação completa.
            </p>
            <Link href="/events" className={buttonClasses({ variant: "secondary", className: "mt-6" })}>
              Ver todos os eventos
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
