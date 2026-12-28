import { formatEventMoment, splitTitle } from "@/components/modules/home/format";
import { formatShortDateRange, getBrasiliaDateKey, getEventDateParts } from "@/lib/utils/date-formatters";

type DateValue = Date | string;

export interface TicketInfoData {
  ticketCode: string;
  event: {
    title: string;
    locationName: string;
    city: string;
    eventDate: DateValue;
    endDate?: DateValue | null;
    entryStartTime?: DateValue;
  };
  sector: { name: string };
  seat?: { row: string; number: number } | null;
}

export function formatSeat(seat: TicketInfoData["seat"]) {
  return seat ? `${seat.row.toUpperCase()}${seat.number}` : "Sem lugar marcado";
}

/** Só a hora quando cai no mesmo dia do evento; data e hora nos demais casos. */
function formatRelativeToEvent(value: DateValue, eventDate: DateValue) {
  return getBrasiliaDateKey(value) === getBrasiliaDateKey(eventDate)
    ? getEventDateParts(value).time
    : formatEventMoment(new Date(value));
}

interface TicketInfoProps {
  ticket: TicketInfoData;
  titleAs: "h1" | "h2" | "h3";
}

export function TicketInfo({ ticket, titleAs: Title }: TicketInfoProps) {
  const { event, sector, seat, ticketCode } = ticket;
  const { name, complement } = splitTitle(event.title);

  return (
    <>
      <Title className="display display-item break-words">
        {name}
        {complement && <span className="mt-2 block font-sans text-base font-bold normal-case">{complement}</span>}
      </Title>
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 [&_dd]:font-bold [&_dt]:text-sm">
        <div className="col-span-2">
          <dt>Data</dt>
          <dd className="tabular-nums">{formatShortDateRange(event.eventDate, event.endDate)}</dd>
        </div>
        {event.entryStartTime && (
          <div className="col-span-2">
            <dt>Abertura dos portões</dt>
            <dd className="tabular-nums">{formatRelativeToEvent(event.entryStartTime, event.eventDate)}</dd>
          </div>
        )}
        <div className="col-span-2">
          <dt>Local</dt>
          <dd>
            {event.locationName}, {event.city}
          </dd>
        </div>
        <div>
          <dt>Setor</dt>
          <dd>{sector.name}</dd>
        </div>
        <div>
          <dt>Assento</dt>
          <dd>{formatSeat(seat)}</dd>
        </div>
        <div className="col-span-2">
          <dt>Código do ingresso</dt>
          <dd className="break-all font-mono text-lg">{ticketCode}</dd>
        </div>
      </dl>
    </>
  );
}
