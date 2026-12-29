interface GateEvent {
  eventDate: string;
  isSelectable: boolean;
  isEnded: boolean;
}

const rankOf = ({ isSelectable, isEnded }: GateEvent) => (isSelectable ? 0 : isEnded ? 2 : 1);

/** Portaria aberta primeiro, depois as que ainda vão abrir e, por fim, os encerrados mais recentes. */
export function sortGateEvents<T extends GateEvent>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const byDate = Date.parse(a.eventDate) - Date.parse(b.eventDate);
    return rankOf(a) - rankOf(b) || (a.isEnded ? -byDate : byDate);
  });
}
