import Link from "next/link";
import type { Sector } from "@prisma/client";
import { buttonClasses } from "@/components/ui/button";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { formatCurrency } from "@/lib/utils/currency";
import { getAvailability } from "./format";

const MAX_SECTORS = 3;

const HEADINGS = {
  available: "Escolha seu ingresso",
  "sold-out": "Ingressos",
  soon: "Ingressos em breve",
};

interface TicketStripProps {
  eventId: string;
  eventTitle: string;
  sectors: Sector[];
}

export function TicketStrip({ eventId, eventTitle, sectors }: TicketStripProps) {
  const isSoldOut = (sector: Sector) => sector.availableCapacity <= 0;
  const visibleSectors = [...sectors]
    .sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || a.price - b.price)
    .slice(0, MAX_SECTORS);
  const hiddenCount = sectors.length - visibleSectors.length;

  const headingId = `ingressos-${eventId}`;

  return (
    <section aria-labelledby={headingId} className="relative overflow-clip">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-24 overflow-clip bg-ink">
        <BackgroundIcons surface="ink" />
      </div>
      <div data-surface="lilac" className="page-shell relative h-full rounded-block bg-lilac py-8 text-ink md:py-10">
        <h3 id={headingId} className="label-caps px-6 font-sans md:text-center">
          <span className="sr-only">{eventTitle}: </span>
          {HEADINGS[getAvailability(sectors)]}
        </h3>
        {visibleSectors.length > 0 && (
          <ul className="mt-4 flex flex-col divide-y divide-ink px-6 md:mt-8 md:flex-row md:divide-x md:divide-y-0 md:px-4">
            {visibleSectors.map((sector) => (
              <li key={sector.id} className="@container flex-1 py-5 md:px-6 md:py-1">
                <div className="flex h-full flex-col items-start justify-between gap-4 @min-[17rem]:flex-row @min-[17rem]:items-end">
                  <div className="min-w-0 wrap-break-word">
                    <h4 className="display text-2xl leading-none xl:text-[1.75rem] xl:leading-none">{sector.name}</h4>
                    <p className="mt-2 text-lg font-bold tabular-nums leading-snug">{formatCurrency(sector.price)}</p>
                    <p className="text-sm">
                      {sector.type === "NUMBERED_SEATS" ? "Lugar marcado" : "Sem lugar marcado"}
                    </p>
                  </div>
                  {!isSoldOut(sector) ? (
                    <Link
                      href={`/events/${eventId}`}
                      aria-label={`Comprar ${sector.name}`}
                      className={buttonClasses({ className: "shrink-0" })}
                    >
                      Comprar
                    </Link>
                  ) : (
                    <span className="flex min-h-11 items-center font-bold uppercase">Esgotado</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {hiddenCount > 0 && (
          <p className="mt-6 px-6 md:px-10">
            <Link href={`/events/${eventId}`} className="font-bold underline underline-offset-4">
              {hiddenCount === 1 ? "Ver mais 1 setor" : `Ver mais ${hiddenCount} setores`}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
