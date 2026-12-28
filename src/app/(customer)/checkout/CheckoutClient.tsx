"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type ReservationItem = {
  id: string;
  quantity: number;
  unitPrice: number;
  sector: {
    name: string;
  };
  seat?: {
    row: string;
    number: number;
  } | null;
};

type CheckoutClientProps = {
  reservationId: string;
  eventId: string;
  isReleased: boolean;
  expiresAt: string;
  totalAmount: number;
  items: ReservationItem[];
  eventName: string;
};

export default function CheckoutClient({
  reservationId,
  eventId,
  isReleased,
  expiresAt,
  totalAmount,
  items,
  eventName,
}: CheckoutClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExpired, setIsExpired] = useState(isReleased);

  useEffect(() => {
    const expireDate = new Date(expiresAt).getTime();
    
    const updateTimer = () => {
      const now = new Date().getTime();
      const distance = expireDate - now;

      if (distance <= 0) {
        setTimeLeft(0);
        setIsExpired(true);
        clearInterval(interval);
      } else {
        setTimeLeft(Math.floor(distance / 1000));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleCheckout = async (action: "APPROVE" | "REJECT") => {
    if (isExpired) {
      toast("error", "O tempo limite de 10 minutos foi atingido. Você precisa selecionar os ingressos novamente.");
      router.push(`/events/${eventId}`);
      return;
    }

    setIsProcessing(true);
    
    try {
      const res = await fetch("/api/checkout/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reservationId,
          action,
          paymentMethod: "SIMULATED_CREDIT_CARD",
          reason: action === "REJECT" ? "Saldo insuficiente (Simulação)" : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao processar checkout");
      }

      if (action === "APPROVE") {
        router.push(`/checkout/success?orderId=${data.orderId}`);
      } else {
        toast("error", data.error || "Pagamento não autorizado pela operadora do cartão. Os assentos foram liberados.");
        setIsExpired(true);
      }
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Erro ao processar checkout");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return "--:--";
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const formattedTotal = formatCurrency(totalAmount);

  const isLastMinute = !isExpired && timeLeft !== null && timeLeft < 60;

  return (
    <div>
      <div
        data-surface="ink"
        className="sticky top-16 z-30 mt-8 flex items-end justify-between gap-6 rounded-block bg-ink px-5 py-4 text-paper md:px-8"
      >
        <div>
          <p className={cn("text-sm", isLastMinute ? "font-bold text-warning" : "text-muted-ink")}>
            {isExpired ? "Reserva" : isLastMinute ? "Último minuto" : "Tempo para pagar"}
          </p>
          {isExpired ? (
            <p className="text-2xl font-bold leading-tight md:text-3xl">Encerrada</p>
          ) : (
            <p role="timer" className="text-2xl font-bold leading-tight tabular-nums md:text-3xl">
              {formatTime(timeLeft)}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-ink">Total</p>
          <p className="text-2xl font-bold leading-tight tabular-nums md:text-3xl">{formattedTotal}</p>
        </div>
      </div>

      <section aria-labelledby="pedido" className="mt-10">
        <h2 id="pedido" className="display-section break-words">
          <span className="sr-only">Seu pedido: </span>
          {eventName}
        </h2>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-4 py-4">
              <div>
                <p className="font-bold">
                  {item.quantity}x {item.sector.name}
                </p>
                {item.seat && (
                  <p className="text-sm text-muted">
                    Assento {item.seat.row.toUpperCase()}
                    {item.seat.number}
                  </p>
                )}
                {item.quantity > 1 && (
                  <p className="text-sm text-muted tabular-nums">{formatCurrency(item.unitPrice)} cada</p>
                )}
              </div>
              <p className="shrink-0 font-bold tabular-nums">{formatCurrency(item.unitPrice * item.quantity)}</p>
            </li>
          ))}
          <li className="flex justify-between gap-4 py-4 text-muted">
            <span>Taxa de serviço</span>
            <span className="tabular-nums">{formatCurrency(0)}</span>
          </li>
        </ul>
      </section>

      {isExpired ? (
        <section role="alert" className="mt-10">
          <h2 className="display-section">Reserva encerrada</h2>
          <p className="mt-4 max-w-[65ch] text-muted">
            O tempo acabou ou o pagamento foi recusado, e os ingressos voltaram para a venda. Nada foi cobrado.
          </p>
          <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={() => router.push(`/events/${eventId}`)}>
            Escolher ingressos de novo
          </Button>
        </section>
      ) : (
        <section aria-labelledby="pagamento" className="mt-10">
          <h2 id="pagamento" className="display-section">
            Pagamento
          </h2>
          <p className="mt-4 text-muted">
            Esta é uma demonstração: nada será cobrado. Escolha o resultado do pagamento.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button size="lg" className="w-full" onClick={() => handleCheckout("APPROVE")} loading={isProcessing}>
              Simular pagamento aprovado
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => handleCheckout("REJECT")}
              disabled={isProcessing}
            >
              Simular pagamento recusado
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
