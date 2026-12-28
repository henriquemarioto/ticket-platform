"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export interface OrganizerCannotBuyModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId?: string;
}

export function OrganizerCannotBuyModal({
  isOpen,
  onClose,
  eventId,
}: OrganizerCannotBuyModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSwitchToCustomer = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      const returnPath = eventId ? `/events/${eventId}` : "";
      router.push(`/login?returnUrl=${returnPath}`);
      router.refresh();
    } catch {
      router.push(`/login?returnUrl=/events/${eventId || ""}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Conta de organizador">
      <p className="text-muted">
        Contas de organizador não compram ingressos. Para comprar, entre com uma conta de cliente.
      </p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={onClose} disabled={isLoading}>
          Voltar
        </Button>
        <Button className="flex-1" onClick={handleSwitchToCustomer} loading={isLoading}>
          Entrar como cliente
        </Button>
      </div>
    </Modal>
  );
}
