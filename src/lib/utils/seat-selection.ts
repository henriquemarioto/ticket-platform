import type { SeatStatus } from "@prisma/client";

export interface SeatView {
  id: string;
  row: string;
  number: number;
  status: SeatStatus;
  reservedUntil: string | null;
  isMine: boolean;
  reservationId?: string;
}

/** Assentos da própria reserva saem da seleção, mas não contam como perdidos para outro comprador. */
export function findLostSelection(selectedIds: string[], seats: SeatView[]) {
  const seatsById = new Map(seats.map((seat) => [seat.id, seat]));
  const unavailableIds = selectedIds.filter((id) => seatsById.get(id)?.status !== "AVAILABLE");

  return {
    unavailableIds,
    takenByOthers: unavailableIds.some((id) => !seatsById.get(id)?.isMine),
  };
}
