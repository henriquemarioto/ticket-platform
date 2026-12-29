"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useSeatMap } from "@/hooks/use-seat-map";
import { savePendingPurchase } from "@/lib/utils/pending-purchase";
import type { SeatView } from "@/lib/utils/seat-selection";
import { OrganizerCannotBuyModal } from "./OrganizerCannotBuyModal";

interface SeatMapProps {
  eventId: string;
  sectorId: string;
  price: number;
  currentUserRole?: string | null;
}

const MAX_SEATS = 6;

const SEAT_STATES = {
  available: { label: "Livre", className: "border-2 border-ink bg-paper text-ink hover:bg-ink hover:text-paper" },
  selected: { label: "Selecionado", className: "bg-cobalt text-paper" },
  mine: { label: "Sua reserva", className: "bg-lilac text-ink" },
  reserved: { label: "Em reserva", className: "border-2 border-dashed border-muted bg-paper text-muted" },
  sold: { label: "Ocupado", className: "bg-line text-muted" },
};

type SeatState = keyof typeof SEAT_STATES;

function getSeatState(seat: SeatView, isSelected: boolean): SeatState {
  if (isSelected) return "selected";
  if (seat.status === "AVAILABLE") return "available";
  if (seat.isMine) return "mine";
  return seat.status === "RESERVED" ? "reserved" : "sold";
}

function SeatMark({ state }: { state: SeatState }) {
  if (state === "sold") return <X className="size-4" aria-hidden="true" />;
  if (state === "mine") return <Star className="size-3 fill-current" aria-hidden="true" />;
  return null;
}

const seatCode = (seat: SeatView) => `${(seat.row || "").toUpperCase()}${seat.number}`;

export function SeatMap({ eventId, sectorId, price, currentUserRole }: SeatMapProps) {
  const { seats, isOffline, selectedSeatIds, setSelectedSeatIds, refresh } = useSeatMap(eventId, sectorId);
  const [reserving, setReserving] = useState(false);
  const [isOrganizerModalOpen, setIsOrganizerModalOpen] = useState(false);
  const router = useRouter();
  const { error: showError, warning, info } = useToast();

  const toggleSeat = (seat: SeatView) => {
    if (currentUserRole === "ORGANIZER") {
      setIsOrganizerModalOpen(true);
      return;
    }

    if (seat.isMine) {
      router.push(`/checkout?reservationId=${seat.reservationId}`);
      return;
    }

    if (seat.status !== "AVAILABLE") return;

    if (selectedSeatIds.includes(seat.id)) {
      setSelectedSeatIds(selectedSeatIds.filter((id) => id !== seat.id));
    } else if (selectedSeatIds.length >= MAX_SEATS) {
      warning(`Você pode selecionar no máximo ${MAX_SEATS} assentos.`);
    } else {
      setSelectedSeatIds([...selectedSeatIds, seat.id]);
    }
  };

  const redirectToLogin = (message: string) => {
    savePendingPurchase({ type: "NUMBERED_SEATS", eventId, sectorId, seatIds: selectedSeatIds });
    info(message);
    router.push(`/login?returnUrl=/events/${eventId}`);
  };

  const handleReserve = async () => {
    if (currentUserRole === "ORGANIZER") {
      setIsOrganizerModalOpen(true);
      return;
    }

    if (selectedSeatIds.length === 0) return;

    if (!currentUserRole) {
      redirectToLogin("Faça login para continuar sua compra de assentos.");
      return;
    }

    setReserving(true);
    try {
      const res = await fetch("/api/seats/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, sectorId, seatIds: selectedSeatIds }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403 && data.code === "ORGANIZER_CANNOT_BUY") {
          setIsOrganizerModalOpen(true);
          return;
        }
        if (res.status === 401) {
          redirectToLogin("Você precisa fazer login para reservar ingressos.");
          return;
        }
        showError(data.error || "Erro ao reservar assentos.");
        if (res.status === 409) await refresh();
        return;
      }

      router.push(`/checkout?reservationId=${data.reservationId}`);
    } catch {
      showError("Ocorreu um erro de conexão.");
    } finally {
      setReserving(false);
    }
  };

  const formattedTotal = formatCurrency(price * selectedSeatIds.length);

  const rows = useMemo(() => {
    const map = new Map<string, SeatView[]>();
    seats?.forEach((seat) => {
      const rowKey = (seat.row || "").toUpperCase();
      if (!map.has(rowKey)) map.set(rowKey, []);
      map.get(rowKey)!.push(seat);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [seats]);

  if (!seats) {
    return isOffline ? (
      <p role="alert" className="py-12 text-center font-medium">
        Não foi possível carregar os lugares. Tentando de novo...
      </p>
    ) : (
      <div role="status" className="flex items-center justify-center gap-3 py-12 font-medium">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
        Carregando lugares...
      </div>
    );
  }

  const hasOwnReservation = seats.some((seat) => seat.isMine);
  const legend = (Object.keys(SEAT_STATES) as SeatState[]).filter((state) => state !== "mine" || hasOwnReservation);
  const selectedCodes = seats.filter((seat) => selectedSeatIds.includes(seat.id)).map(seatCode);

  return (
    <>
      <div className="flex flex-col max-sm:min-h-[calc(100dvh-6.25rem)]">
        <ul aria-label="Legenda" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          {legend.map((state) => (
            <li key={state} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none flex size-5 items-center justify-center rounded-t-md rounded-b-xs",
                  SEAT_STATES[state].className
                )}
              >
                <SeatMark state={state} />
              </span>
              {SEAT_STATES[state].label}
            </li>
          ))}
        </ul>
        <p role="status" className={cn("mt-3 text-sm", isOffline ? "font-bold text-danger" : "text-muted")}>
          {isOffline ? "Sem conexão, tentando de novo..." : "Atualizado a cada 5 segundos"}
        </p>

        <p className="label-caps mt-6 rounded-block bg-ink py-2.5 text-center text-paper">Palco ou tela</p>

        <div className="-mx-6 overflow-x-auto py-6">
          <div className="mx-auto flex w-max flex-col gap-2 px-6">
            {rows.map(([rowName, rowSeats]) => (
              <div key={rowName} role="group" aria-label={`Fileira ${rowName}`} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="sticky left-0 z-10 flex h-10 w-8 items-center justify-center bg-paper font-bold"
                >
                  {rowName}
                </span>
                {rowSeats.map((seat) => {
                  const state = getSeatState(seat, selectedSeatIds.includes(seat.id));
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      className={cn(
                        "flex size-10 shrink-0 scroll-mx-12 scroll-mb-32 flex-col items-center justify-center rounded-t-lg rounded-b-sm text-sm font-bold leading-none tabular-nums transition-colors duration-150",
                        SEAT_STATES[state].className
                      )}
                      disabled={state === "reserved" || state === "sold"}
                      aria-pressed={state === "available" || state === "selected" ? state === "selected" : undefined}
                      aria-label={`Assento ${seat.number}, fileira ${rowName}, ${
                        state === "mine" ? "sua reserva, ir para o pagamento" : SEAT_STATES[state].label.toLowerCase()
                      }`}
                      title={`Assento ${seatCode(seat)}`}
                      onClick={() => toggleSeat(seat)}
                    >
                      <SeatMark state={state} />
                      {state !== "sold" && seat.number}
                    </button>
                  );
                })}
                <span aria-hidden="true" className="w-8 text-center font-bold">
                  {rowName}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          data-surface="ink"
          className="sticky -bottom-6 z-20 -mx-6 -mb-6 mt-auto flex items-center justify-between gap-4 bg-ink px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-paper"
        >
          <div aria-live="polite">
            <p className="text-sm leading-tight text-muted-ink">
              {selectedCodes.length === 0 ? `Escolha até ${MAX_SEATS} lugares` : selectedCodes.join(", ")}
            </p>
            <p className="text-xl font-bold leading-tight tabular-nums">
              {selectedCodes.length === 0 ? `${formatCurrency(price)} cada` : formattedTotal}
            </p>
          </div>
          <Button
            size="lg"
            className="max-sm:px-4"
            disabled={selectedSeatIds.length === 0}
            loading={reserving}
            onClick={handleReserve}
          >
            {reserving ? "Reservando..." : "Avançar para pagamento"}
          </Button>
        </div>
      </div>

      <OrganizerCannotBuyModal
        isOpen={isOrganizerModalOpen}
        onClose={() => setIsOrganizerModalOpen(false)}
        eventId={eventId}
      />
    </>
  );
}
