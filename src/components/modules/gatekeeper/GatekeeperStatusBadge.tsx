import { Badge } from "@/components/ui/badge";
import { GatekeeperEvent } from "./types";

export function GatekeeperStatusBadge({ event }: { event: GatekeeperEvent }) {
  if (event.isEnded) return <Badge variant="neutral">Evento encerrado</Badge>;
  if (!event.isEntryOpen) return <Badge variant="warning">Portões fechados</Badge>;
  return <Badge variant="success">Portões abertos</Badge>;
}
