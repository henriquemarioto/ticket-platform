"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TicketSelector } from "./TicketSelector";
import { SeatMap } from "./SeatMap";
import { Sector } from "@prisma/client";
import { Modal } from "@/components/ui/modal";
import { OrganizerCannotBuyModal } from "./OrganizerCannotBuyModal";

interface SectorItemProps {
  sector: Sector;
  eventId: string;
  currentUserRole?: string | null;
  isOnSale: boolean;
}

export function SectorItem({ sector, eventId, currentUserRole, isOnSale }: SectorItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOrganizerModalOpen, setIsOrganizerModalOpen] = useState(false);

  const isSoldOut = sector.availableCapacity <= 0;
  const isNumbered = sector.type === "NUMBERED_SEATS";
  // Sem lugares livres, o mapa ainda leva o cliente à própria reserva em andamento.
  const canOpen = isOnSale && (isNumbered || !isSoldOut);

  const formattedPrice = formatCurrency(sector.price);

  const handleToggleSelect = () => {
    if (currentUserRole === "ORGANIZER") {
      setIsOrganizerModalOpen(true);
      return;
    }
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="py-5 last:pb-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="display break-words text-2xl leading-none">{sector.name}</h3>
          <p className="mt-2 text-lg font-bold leading-snug tabular-nums">{formattedPrice}</p>
          <p className="text-sm">{isNumbered ? "Lugar marcado" : "Sem lugar marcado"}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {isSoldOut && <Badge className="bg-ink text-paper">Esgotado</Badge>}
          {canOpen && (
            <Button
              variant={isSoldOut || (isExpanded && !isNumbered) ? "outline" : "secondary"}
              aria-expanded={isNumbered ? undefined : isExpanded}
              aria-haspopup={isNumbered ? "dialog" : undefined}
              onClick={handleToggleSelect}
            >
              {isNumbered ? "Ver lugares" : isExpanded ? "Cancelar" : "Selecionar"}
              <span className="sr-only">: {sector.name}</span>
            </Button>
          )}
        </div>
      </div>

      {isExpanded && canOpen && (
        isNumbered ? (
          <Modal
            isOpen={isExpanded}
            onClose={() => setIsExpanded(false)}
            title={sector.name}
            className="max-w-4xl overflow-hidden max-sm:h-dvh max-sm:max-h-none max-sm:rounded-none"
          >
            <SeatMap
              eventId={eventId}
              sectorId={sector.id}
              price={sector.price}
              currentUserRole={currentUserRole}
            />
          </Modal>
        ) : (
          <div className="mt-5">
            <TicketSelector
              sectorId={sector.id}
              price={sector.price}
              availableCapacity={sector.availableCapacity}
              currentUserRole={currentUserRole}
              eventId={eventId}
            />
          </div>
        )
      )}

      <OrganizerCannotBuyModal
        isOpen={isOrganizerModalOpen}
        onClose={() => setIsOrganizerModalOpen(false)}
        eventId={eventId}
      />
    </div>
  );
}
