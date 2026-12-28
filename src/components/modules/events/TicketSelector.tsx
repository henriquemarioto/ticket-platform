"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { Minus, Plus } from "lucide-react";
import { savePendingPurchase } from "@/lib/utils/pending-purchase";
import { OrganizerCannotBuyModal } from "./OrganizerCannotBuyModal";

interface TicketSelectorProps {
  sectorId: string;
  price: number;
  availableCapacity: number;
  currentUserRole?: string | null;
  eventId: string;
}

export function TicketSelector({
  sectorId,
  price,
  availableCapacity,
  currentUserRole,
  eventId,
}: TicketSelectorProps) {
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isOrganizerModalOpen, setIsOrganizerModalOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const maxAllowed = Math.min(6, availableCapacity);

  const increment = () => setQuantity((q) => (q < maxAllowed ? q + 1 : q));
  const decrement = () => setQuantity((q) => (q > 1 ? q - 1 : q));

  const formattedTotal = formatCurrency(price * quantity);

  const handleReserve = async () => {
    if (currentUserRole === "ORGANIZER") {
      setIsOrganizerModalOpen(true);
      return;
    }

    if (!currentUserRole) {
      savePendingPurchase({ type: "GENERAL_ADMISSION", eventId, sectorId, quantity });
      toast("info", "Faça login para continuar sua compra.");
      router.push(`/login?returnUrl=/events/${eventId}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/reservations/general-admission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectorId, quantity }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403 && data.code === "ORGANIZER_CANNOT_BUY") {
          setIsOrganizerModalOpen(true);
          return;
        }
        if (res.status === 401) {
          savePendingPurchase({ type: "GENERAL_ADMISSION", eventId, sectorId, quantity });
          toast("info", "Você precisa fazer login para reservar ingressos.");
          router.push(`/login?returnUrl=/events/${eventId}`);
          return;
        }
        toast("error", data.error || "Erro ao reservar ingressos.");
        return;
      }

      router.push(`/checkout?reservationId=${data.reservation.id}`);
    } catch {
      toast("error", "Ocorreu um erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        <div role="group" aria-label="Quantidade de ingressos" className="flex items-center justify-between gap-4">
          <span className="font-bold">Quantidade</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Diminuir quantidade"
              onClick={decrement}
              disabled={quantity <= 1 || loading}
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            <output aria-live="polite" className="w-8 text-center text-xl font-bold tabular-nums">
              {quantity}
            </output>
            <Button
              variant="outline"
              size="icon"
              aria-label="Aumentar quantidade"
              onClick={increment}
              disabled={quantity >= maxAllowed || loading}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <p className="flex items-baseline justify-between gap-4">
          <span className="font-bold">Total</span>
          <span className="text-2xl font-bold tabular-nums">{formattedTotal}</span>
        </p>
        <Button size="lg" className="w-full" onClick={handleReserve} loading={loading}>
          {loading ? "Reservando..." : "Ir para pagamento"}
        </Button>
      </div>

      <OrganizerCannotBuyModal
        isOpen={isOrganizerModalOpen}
        onClose={() => setIsOrganizerModalOpen(false)}
        eventId={eventId}
      />
    </>
  );
}
