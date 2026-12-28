"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DangerModal } from "@/components/ui/danger-modal";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { EventStatus } from "@prisma/client";

interface EventStatusActionsProps {
  eventId: string;
  currentStatus: EventStatus;
  activeTickets?: number;
}

const STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Rascunho",
  PUBLISHED: "Publicado",
  CLOSED: "Encerrado",
  FINISHED: "Finalizado",
  CANCELLED: "Cancelado",
};

export function EventStatusActions({ eventId, currentStatus, activeTickets }: EventStatusActionsProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const router = useRouter();
  const toast = useToast();

  const handleUpdateStatus = async (newStatus: EventStatus) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/events/${eventId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao atualizar status");
      }

      toast.success("Status do evento atualizado.");

      setIsModalOpen(false);
      setIsCancelModalOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao atualizar status");
    } finally {
      setIsLoading(false);
    }
  };

  const getAvailableActions = () => {
    switch (currentStatus) {
      case "DRAFT":
        return [{ label: "Publicar evento", status: "PUBLISHED", variant: "primary" as const }];
      case "PUBLISHED":
        return [{ label: "Encerrar vendas", status: "CLOSED", variant: "secondary" as const }];
      case "CLOSED":
        return [
          { label: "Reabrir vendas", status: "PUBLISHED", variant: "primary" as const },
          { label: "Finalizar evento", status: "FINISHED", variant: "secondary" as const }
        ];
      default:
        return [];
    }
  };

  const actions = getAvailableActions();
  const cancelledTicketsNotice =
    activeTickets === undefined
      ? "Os ingressos ainda não utilizados serão cancelados"
      : activeTickets === 0
        ? "Nenhum ingresso ativo será afetado"
        : activeTickets === 1
          ? "1 ingresso ativo será cancelado"
          : `${activeTickets} ingressos ativos serão cancelados`;

  if (actions.length === 0) {
    return null;
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setIsModalOpen(true)}>
        Alterar status
      </Button>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Alterar status"
      >
        <div className="space-y-4">
          <p className="text-muted">
            O evento está como <strong className="text-ink">{STATUS_LABELS[currentStatus]}</strong>. O que você quer fazer?
          </p>
          
          <div className="flex flex-col gap-3">
            {actions.map((action) => (
              <Button
                key={action.status}
                variant={action.variant}
                loading={isLoading}
                onClick={() => handleUpdateStatus(action.status as EventStatus)}
                className="w-full"
              >
                {action.label}
              </Button>
            ))}
            <Button
              variant="danger"
              disabled={isLoading}
              onClick={() => {
                setIsModalOpen(false);
                setIsCancelModalOpen(true);
              }}
              className="w-full"
            >
              Cancelar evento
            </Button>
          </div>

          <Button variant="ghost" className="w-full" onClick={() => setIsModalOpen(false)} disabled={isLoading}>
            Voltar
          </Button>
        </div>
      </Modal>

      <DangerModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={() => handleUpdateStatus("CANCELLED")}
        title="Cancelar este evento?"
        description={`${cancelledTicketsNotice}, com estorno simulado aos compradores, e as reservas em andamento serão desfeitas. Esta ação não pode ser revertida.`}
        confirmText="Cancelar evento"
        cancelText="Manter evento"
        isLoading={isLoading}
      />
    </>
  );
}
