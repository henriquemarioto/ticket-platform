import { listPublicEvents } from "@/services/event.service";
import { formatCurrency } from "@/lib/utils/currency";
import { getEventDateParts } from "@/lib/utils/date-formatters";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";
import { EventFinder } from "@/components/modules/home/event-finder";
import { FeaturedCarousel } from "@/components/modules/home/featured-carousel";
import { HomeClosing } from "@/components/modules/home/home-closing";
import { HomeHero } from "@/components/modules/home/home-hero";
import { ProgramList, type ProgramItem } from "@/components/modules/home/program-list";
import { TicketStrip } from "@/components/modules/home/ticket-strip";
import { pickFeatured } from "@/components/modules/home/featured";
import { getAvailability, splitTitle } from "@/components/modules/home/format";
import { BackgroundIcons } from "@/components/ui/background-icons";

type HomeEvent = Awaited<ReturnType<typeof listPublicEvents>>[number];

const PROGRAM_SIZE = 8;

function getPriceLabel({ sectors, minPrice }: HomeEvent) {
  const availability = getAvailability(sectors);
  if (availability === "soon") return "Ingressos em breve";
  return availability === "sold-out" ? "Esgotado" : `a partir de ${formatCurrency(minPrice)}`;
}

function toProgramItem(event: HomeEvent): ProgramItem {
  const { day, month, weekday, time } = getEventDateParts(event.eventDate);
  return {
    id: event.id,
    ...splitTitle(event.title),
    bannerUrl: event.bannerUrl,
    day,
    month,
    weekdayAndTime: `${weekday}, ${time}`,
    place: `${event.locationName}, ${event.city}`,
    price: getPriceLabel(event),
  };
}

export default async function HomePage() {
  const events = await listPublicEvents({});

  if (events.length === 0) return <EmptyAgenda />;

  const slides = pickFeatured(events).map((event, position) => ({
    id: event.id,
    title: event.title,
    content: (
      <>
        <HomeHero event={event} availability={getAvailability(event.sectors)} position={position} />
        <TicketStrip eventId={event.id} eventTitle={event.title} sectors={event.sectors} />
      </>
    ),
  }));

  return (
    <>
      <FeaturedCarousel slides={slides} />
      <div className="relative overflow-clip">
        <BackgroundIcons surface="paper" />
        <section aria-labelledby="programacao" className="page-shell relative py-16 lg:py-28">
          <Reveal>
            <h2 id="programacao" className="display-page">
              Programação
            </h2>
          </Reveal>
          <div className="mb-10 mt-6">
            <EventFinder />
          </div>
          <ProgramList items={events.slice(0, PROGRAM_SIZE).map(toProgramItem)} />
        </section>
      </div>
      <HomeClosing eventCount={events.length} />
    </>
  );
}

function EmptyAgenda() {
  return (
    <section data-surface="ink" className="relative overflow-clip bg-ink text-paper">
      <BackgroundIcons surface="ink" />
      <GraphicShape shape="d" tone="lilac" className="right-[6%] top-0 w-56 rotate-90 lg:w-96" />
      <div className="page-shell relative flex min-h-[calc(100dvh-4rem)] flex-col justify-end py-16 lg:py-28">
        <h1 className="display-page max-w-3xl">Nenhum evento à venda agora</h1>
        <p className="mt-4 max-w-md text-lg">Novos eventos aparecem aqui assim que as vendas abrirem.</p>
      </div>
    </section>
  );
}
