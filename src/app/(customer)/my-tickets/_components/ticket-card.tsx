"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DangerModal } from "@/components/ui/danger-modal";
import { EventPhoto } from "@/components/ui/event-photo";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import { formatSeat, TicketInfo, type TicketInfoData } from "./ticket-info";
import { getTicketStatus } from "./ticket-status";

export interface TicketItemData extends TicketInfoData {
  id: string;
  qrPayload: string;
  status: string;
  usedAt?: Date | string | null;
  event: TicketInfoData["event"] & { id: string; bannerUrl?: string | null };
  sector: { name: string; price?: number };
}

interface TicketCardProps {
  ticket: TicketItemData;
  onShowQR: (ticket: TicketItemData) => void;
  onTicketCancelled?: () => void;
}

export function TicketCard({ ticket, onShowQR, onTicketCancelled }: TicketCardProps) {
  const { event, sector, seat } = ticket;
  const { success, error: showError } = useToast();
  const [isSharing, setIsSharing] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [now] = useState(() => Date.now());
  const isEventFuture = new Date(event.eventDate).getTime() > now;
  const isActive = ticket.status === "ACTIVE";
  const canCancel = isActive && isEventFuture;
  const { label, variant } = getTicketStatus(ticket);
  const isHighlighted = variant === "success";

  const handleShare = async () => {
    try {
      setIsSharing(true);
      const res = await fetch(`/api/tickets/${ticket.id}/share`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Erro ao compartilhar");

      const url = `${window.location.origin}${data.shareUrl}`;
      await navigator.clipboard.writeText(url);

      success("Link copiado para a área de transferência.");
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : "Erro ao compartilhar";
      showError(msg);
    } finally {
      setIsSharing(false);
    }
  };

  const handleCancelTicket = async () => {
    try {
      setIsCancelling(true);
      const res = await fetch(`/api/tickets/${ticket.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao cancelar ingresso");
      }

      success("Ingresso cancelado com sucesso e valor estornado.");
      setIsCancelModalOpen(false);
      onTicketCancelled?.();
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : "Erro ao cancelar ingresso";
      showError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  const refund =
    typeof sector.price === "number"
      ? ` O valor de ${formatCurrency(sector.price)} será estornado no método original de pagamento.`
      : "";

  return (
    <>
      <article
        data-surface={isHighlighted ? "lilac" : undefined}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-block text-ink",
          isHighlighted ? "bg-lilac" : "bg-paper-dim"
        )}
      >
        {event.bannerUrl && (
          <div className="relative aspect-[5/2] shrink-0">
            <EventPhoto
              src={event.bannerUrl}
              title={event.title}
              sizes="(min-width: 1024px) 600px, 100vw"
              className={isHighlighted ? undefined : "grayscale"}
            />
          </div>
        )}
        <div className="flex flex-1 flex-col p-6">
          <Badge variant={variant} className={cn("mb-4 self-start", variant === "neutral" && "bg-ink text-paper")}>
            {label}
          </Badge>
          <TicketInfo ticket={ticket} titleAs="h2" />
          <div className="mt-auto flex flex-wrap gap-3 pt-8">
            <Button variant={isActive ? "primary" : "secondary"} onClick={() => onShowQR(ticket)}>
              {isActive ? "Ver QR code" : "Ver ingresso"}
            </Button>
            <Button variant="outline" onClick={handleShare} loading={isSharing}>
              Compartilhar
            </Button>
            {canCancel && (
              <Button variant="ghost" className="px-2" onClick={() => setIsCancelModalOpen(true)}>
                Cancelar ingresso
              </Button>
            )}
          </div>
        </div>
      </article>

      <DangerModal
        isOpen={isCancelModalOpen}
        onClose={() => !isCancelling && setIsCancelModalOpen(false)}
        onConfirm={handleCancelTicket}
        title="Cancelar ingresso?"
        description={`${event.title}. Setor ${sector.name}, ${seat ? `assento ${formatSeat(seat)}` : "sem lugar marcado"}.${refund} O QR code deixa de valer, o lugar volta à venda e não dá para desfazer.`}
        cancelText="Voltar"
        confirmText="Sim, cancelar ingresso"
        isLoading={isCancelling}
      />
    </>
  );
}
