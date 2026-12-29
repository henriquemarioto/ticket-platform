"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

const STORAGE_KEY = "portfolio-notice-seen";

const subscribeToNothing = () => () => {};

function hasSeenNotice() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function PortfolioNotice() {
  const descriptionId = useId();
  const [isDismissed, setIsDismissed] = useState(false);
  const hasSeen = useSyncExternalStore(subscribeToNothing, hasSeenNotice, () => true);

  const handleClose = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Sem armazenamento, o aviso só volta na próxima visita.
    }
  };

  return (
    <Modal
      isOpen={!hasSeen && !isDismissed}
      onClose={handleClose}
      title="Este site é um portfólio"
      aria-describedby={descriptionId}
    >
      <p id={descriptionId} className="text-muted">
        O Ticket Platform é um projeto de demonstração e não vende ingressos de verdade. Nenhum evento
        está à venda aqui, nada é cobrado e os ingressos não valem. Explore à vontade.
      </p>
      <Button className="mt-6 w-full" onClick={handleClose}>
        Entendi
      </Button>
    </Modal>
  );
}
