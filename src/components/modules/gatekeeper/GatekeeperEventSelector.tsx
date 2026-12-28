"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatShortDateRange, formatEntryTime } from "@/lib/utils/date-formatters";
import { GatekeeperEvent } from "./types";
import { GatekeeperStatusBadge } from "./GatekeeperStatusBadge";

interface GatekeeperEventSelectorProps {
  events: GatekeeperEvent[];
  onSelectEvent: (event: GatekeeperEvent) => void;
}

export function GatekeeperEventSelector({
  events,
  onSelectEvent,
}: GatekeeperEventSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEvents = events.filter((event) => {
    const term = searchTerm.toLowerCase();
    return (
      event.title.toLowerCase().includes(term) ||
      event.locationName.toLowerCase().includes(term) ||
      (event.street && event.street.toLowerCase().includes(term)) ||
      (event.neighborhood && event.neighborhood.toLowerCase().includes(term)) ||
      event.city.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h1 className="display display-page">Escolha o evento</h1>
        <p className="max-w-[65ch] text-lg text-muted-ink">
          Abra a portaria do evento em que você vai conferir os ingressos.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="space-y-3 rounded-block bg-ink-raised p-6 sm:p-8">
          <h2 className="display text-3xl">Nenhum evento liberado para você</h2>
          <p className="max-w-[65ch] text-muted-ink">
            Peça ao organizador para incluir sua conta na portaria do evento.
          </p>
        </div>
      ) : (
        <>
          <div className="max-w-xl">
            <Input
              type="search"
              label="Buscar evento"
              placeholder="Nome, local ou cidade"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={<Search />}
              className="min-h-14 text-lg"
            />
          </div>

          <p role="status" className={filteredEvents.length === 0 ? "text-lg" : "sr-only"}>
            {filteredEvents.length === 0 &&
              `Nenhum evento encontrado para “${searchTerm}”. Tente outro nome, local ou cidade.`}
          </p>

          <ul className="divide-y divide-smoke border-y border-smoke empty:hidden">
            {filteredEvents.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
              >
                <div className="min-w-0 space-y-3">
                  <GatekeeperStatusBadge event={event} />
                  <h2 className="display display-item break-words">{event.title}</h2>
                  <div className="text-base text-muted-ink tabular-nums">
                    <p className="font-bold text-paper">
                      {formatEntryTime(event.entryStartTime, event.eventDate)}
                    </p>
                    <p>{formatShortDateRange(event.eventDate, event.endDate)}</p>
                    <p>
                      {event.locationName}, {event.city}
                    </p>
                    <p>
                      Entraram {event.totalCheckedIn} de {event.totalSold}
                    </p>
                  </div>
                </div>

                {event.isSelectable ? (
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => onSelectEvent(event)}
                    className="min-h-14 w-full shrink-0 lg:w-auto"
                  >
                    Abrir portaria
                    <span className="sr-only"> de {event.title}</span>
                  </Button>
                ) : (
                  <p className="shrink-0 text-base text-muted-ink lg:max-w-60">
                    {event.isEnded
                      ? "Este evento já terminou."
                      : "A portaria libera quando os portões abrirem."}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
