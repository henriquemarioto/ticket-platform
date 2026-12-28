import type { BadgeProps } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils/date-formatters";

interface TicketStatusSource {
  status: string;
  usedAt?: Date | string | null;
  event: { status?: string; endDate?: Date | string | null };
}

interface TicketStatus {
  label: string;
  variant: BadgeProps["variant"];
  /** Por que o ingresso não vale mais para entrada. */
  invalidReason?: string;
}

export function getTicketStatus({ status, usedAt, event }: TicketStatusSource): TicketStatus {
  if (status === "USED") {
    return {
      label: "Utilizado",
      variant: "warning",
      invalidReason: usedAt
        ? `Entrada registrada em ${formatDateTime(usedAt)}.`
        : "A entrada com este ingresso já foi registrada.",
    };
  }

  if (status === "CANCELLED") {
    if (event.status === "CANCELLED") {
      return {
        label: "Evento cancelado",
        variant: "danger",
        invalidReason: "O organizador cancelou este evento. O ingresso não vale mais para entrada.",
      };
    }
    return {
      label: "Cancelado",
      variant: "danger",
      invalidReason: event.status
        ? "O titular cancelou este ingresso. Ele não vale mais para entrada."
        : "Este ingresso foi cancelado e não vale mais para entrada.",
    };
  }

  if (event.endDate && new Date(event.endDate).getTime() < Date.now()) {
    return { label: "Encerrado", variant: "neutral" };
  }

  return { label: "Válido", variant: "success" };
}
