import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { findLostSelection, type SeatView } from "@/lib/utils/seat-selection";

const POLLING_INTERVAL_MS = 5000;
const REQUEST_TIMEOUT_MS = 20_000;

async function fetchSectorSeats(eventId: string, sectorId: string): Promise<SeatView[]> {
  const res = await fetch(`/api/events/${eventId}/seats`, {
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error("Erro ao carregar assentos");
  const data: { sectors: Array<{ id: string; seats: SeatView[] }> } = await res.json();
  return data.sectors.find((sector) => sector.id === sectorId)?.seats ?? [];
}

/** Mapa consultado a cada 5 segundos com a aba visível (ADR 0013), com a seleção mantida em dia. */
export function useSeatMap(eventId: string, sectorId: string) {
  const [seats, setSeats] = useState<SeatView[] | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const selectedRef = useRef<string[]>([]);
  const activeRequest = useRef<symbol | null>(null);
  const { warning } = useToast();

  useEffect(() => {
    selectedRef.current = selectedSeatIds;
  }, [selectedSeatIds]);

  const discardPendingRequest = useCallback(() => {
    activeRequest.current = null;
  }, []);

  const refresh = useCallback(() => {
    const request = Symbol();
    activeRequest.current = request;

    return fetchSectorSeats(eventId, sectorId)
      .then((nextSeats) => {
        if (activeRequest.current !== request) return;
        activeRequest.current = null;

        const { unavailableIds, takenByOthers } = findLostSelection(selectedRef.current, nextSeats);
        setSeats(nextSeats);
        setIsOffline(false);
        if (unavailableIds.length > 0) {
          selectedRef.current = selectedRef.current.filter((id) => !unavailableIds.includes(id));
          setSelectedSeatIds(selectedRef.current);
        }
        if (takenByOthers) {
          warning("Um ou mais assentos selecionados ficaram indisponíveis.");
        }
      })
      .catch(() => {
        if (activeRequest.current !== request) return;
        activeRequest.current = null;
        setIsOffline(true);
      });
  }, [eventId, sectorId, warning]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible" && !activeRequest.current) refresh();
    };

    refreshIfVisible();
    const interval = setInterval(refreshIfVisible, POLLING_INTERVAL_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      discardPendingRequest();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refresh, discardPendingRequest]);

  return { seats, isOffline, selectedSeatIds, setSelectedSeatIds, refresh };
}
