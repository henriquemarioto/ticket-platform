import Link from "next/link";
import { listPublicEvents } from "@/services/event.service";
import { eventFiltersSchema } from "@/lib/validations/events";
import { EventSearchBar } from "@/components/modules/events/event-search-bar";
import { CategoryPills } from "@/components/modules/events/category-pills";
import { EventCard } from "@/components/modules/events/event-card";
import { AdvancedFiltersDrawer } from "@/components/modules/events/advanced-filters-drawer";
import { ActiveFilterChips } from "@/components/modules/events/active-filter-chips";
import { buttonClasses } from "@/components/ui/button";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";
import { BackgroundIcons } from "@/components/ui/background-icons";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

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
        <GraphicShape shape="d" tone="lilac" className="right-[22%] top-0 w-44 rotate-90 max-md:hidden lg:w-52" />
        <GraphicShape shape="hook" tone="cobalt" className="-right-4 top-8 w-24 md:-right-7 md:w-36 lg:top-14 lg:w-40" />
        <div className="page-shell relative pb-10 pt-16 lg:pb-14 lg:pt-28">
          <h1 className="display-page">Eventos</h1>
          <p role="status" className="mt-3 text-lg tabular-nums">
            {events.length} {events.length === 1 ? "evento encontrado" : "eventos encontrados"}
          </p>
        </div>
      </header>

      <div className="relative overflow-clip">
        <BackgroundIcons surface="paper" />
        <div className="page-shell relative pb-16 pt-8 lg:pb-28 lg:pt-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex w-full items-end gap-2 lg:max-w-md">
              <EventSearchBar />
              <AdvancedFiltersDrawer />
            </div>
            <CategoryPills />
          </div>
          <ActiveFilterChips />

          {!filters.success && (
            <p role="alert" className="mt-4 font-medium text-danger">
              Alguns filtros são inválidos, então mostramos todos os eventos. Revise os valores e tente de novo.
            </p>
          )}

          <h2 className="sr-only">Resultados</h2>
          {events.length > 0 ? (
            <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 xl:grid-cols-4">
              {events.map((event, index) => (
                <Reveal key={event.id} className="h-full" delay={(index % 4) * 70}>
                  <EventCard
                    id={event.id}
                    title={event.title}
                    eventDate={event.eventDate}
                    endDate={event.endDate}
                    locationName={event.locationName}
                    city={event.city}
                    bannerUrl={event.bannerUrl}
                    minPrice={event.sectors.length > 0 ? event.minPrice : null}
                    category={event.category}
                    isAdult={event.isAdult}
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-10 border-t border-line py-16 lg:mt-14 lg:py-24">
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
      </div>
    </>
  );
}
