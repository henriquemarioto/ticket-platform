import Link from "next/link";
import { listPublicEvents } from "@/services/event.service";
import { getSession } from "@/lib/auth";
import { EVENT_CATEGORIES_OPTIONS, getEventCategoryPluralLabel } from "@/lib/constants/event-categories";
import { formatCurrency } from "@/lib/utils/currency";
import { getEventDateParts } from "@/lib/utils/date-formatters";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";
import { CategoryPhotos } from "@/components/modules/home/category-photos";
import { EventFinder } from "@/components/modules/home/event-finder";
import { Faq } from "@/components/modules/home/faq";
import { FeaturedCarousel } from "@/components/modules/home/featured-carousel";
import { HomeClosing } from "@/components/modules/home/home-closing";
import { HomeHero } from "@/components/modules/home/home-hero";
import { ProgramList, type ProgramItem } from "@/components/modules/home/program-list";
import { TicketMarquee } from "@/components/modules/home/ticket-marquee";
import { TicketStrip } from "@/components/modules/home/ticket-strip";
import { pickFeatured } from "@/components/modules/home/featured";
import { getAvailability, splitTitle } from "@/components/modules/home/format";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { Tilt } from "@/components/ui/tilt";

type HomeEvent = Awaited<ReturnType<typeof listPublicEvents>>[number];

const PROGRAM_SIZE = 8;
const MIN_CATEGORIES = 2;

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

function getCategories(events: HomeEvent[]) {
  return EVENT_CATEGORIES_OPTIONS.flatMap(({ value }) => {
    const categoryEvents = events.filter(({ category }) => category === value);
    const photoUrl = categoryEvents.findLast(({ bannerUrl }) => bannerUrl)?.bannerUrl;
    if (!photoUrl) return [];
    return [{ value, label: getEventCategoryPluralLabel(value), count: categoryEvents.length, photoUrl }];
  });
}

export default async function HomePage() {
  const [events, session] = await Promise.all([listPublicEvents({}), getSession()]);

  if (events.length === 0) return <EmptyAgenda />;

  const categories = getCategories(events);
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
      <Tilt>
        <section aria-labelledby="programacao" className="page-shell py-16 lg:py-28">
          <Reveal>
            <h2 id="programacao" className="display-page">
              Programação
            </h2>
          </Reveal>
          <div className="mb-10 mt-6">
            <EventFinder />
          </div>
          <ProgramList items={events.slice(0, PROGRAM_SIZE).map(toProgramItem)} />
          <Link
            href="/events"
            className="display mt-8 inline-flex min-h-11 items-center gap-2 text-2xl underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">+</span>
            {events.length === 1 ? "Ver 1 evento" : `Ver todos os ${events.length} eventos`}
          </Link>
        </section>
      </Tilt>
      {categories.length >= MIN_CATEGORIES && <CategoryPhotos categories={categories} />}
      <TicketMarquee />
      <Faq />
      <HomeClosing role={session?.role} />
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
