"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatShortDateRange, formatEntryTime } from "@/lib/utils/date-formatters";
import { GatekeeperEvent } from "./types";
import { GatekeeperStatusBadge } from "./GatekeeperStatusBadge";

interface GatekeeperHeaderProps {
  event: GatekeeperEvent;
  onSwitchEvent: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function GatekeeperHeader({
  event,
  onSwitchEvent,
  onRefresh,
  isRefreshing,
}: GatekeeperHeaderProps) {
  return (
    <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 space-y-3">
        <GatekeeperStatusBadge event={event} />
        <h1 className="display display-section break-words">{event.title}</h1>
        <div className="text-base text-muted-ink">
          <p className="font-bold text-paper">{formatEntryTime(event.entryStartTime, event.eventDate)}</p>
          <p>{formatShortDateRange(event.eventDate, event.endDate)}</p>
          <p>
            {event.locationName}, {event.city}
          </p>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={onSwitchEvent} className="px-4">
          <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
          Trocar evento
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-busy={isRefreshing}
          className="px-4"
        >
          <RefreshCw className={`size-5 shrink-0 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden="true" />
          Atualizar
        </Button>
      </div>
    </header>
  );
}
