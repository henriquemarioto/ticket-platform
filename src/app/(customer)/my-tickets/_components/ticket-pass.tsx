import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TicketInfo, type TicketInfoData } from "./ticket-info";
import { getTicketStatus } from "./ticket-status";

interface TicketPassProps {
  ticket: TicketInfoData & {
    status: string;
    usedAt?: Date | string | null;
    qrPayload: string;
    event: { status?: string };
  };
  titleAs: "h1" | "h3";
}

/** Ingresso aberto para a portaria. O QR code dá lugar ao motivo quando a entrada não é mais possível. */
export function TicketPass({ ticket, titleAs }: TicketPassProps) {
  const { label, variant, invalidReason } = getTicketStatus(ticket);

  return (
    <div className="overflow-hidden rounded-block text-ink">
      {invalidReason ? (
        <div
          className={cn(
            "flex min-h-64 flex-col justify-end p-6",
            variant === "warning" ? "bg-warning" : "bg-danger text-paper"
          )}
        >
          <p className="display display-page">{label}</p>
          <p className="mt-3">{invalidReason}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center bg-paper pb-6 pt-4">
          <QRCodeSVG
            value={ticket.qrPayload}
            size={336}
            level="M"
            marginSize={4}
            title={`QR code do ingresso ${ticket.ticketCode}`}
            className="h-auto w-full max-w-84"
          />
          <Badge variant={variant}>{label}</Badge>
        </div>
      )}
      <div className="bg-lilac p-6">
        <TicketInfo ticket={ticket} titleAs={titleAs} />
      </div>
    </div>
  );
}
