"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TicketCard, type TicketItemData } from "./ticket-card";
import { TicketPass } from "./ticket-pass";

interface TicketTabsProps {
  upcomingTickets: TicketItemData[];
  pastTickets: TicketItemData[];
}

export function TicketTabs({ upcomingTickets, pastTickets }: TicketTabsProps) {
  const router = useRouter();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedTicket, setSelectedTicket] = useState<TicketItemData | null>(null);

  const tabs = [
    { id: "proximos", label: "Próximos", tickets: upcomingTickets },
    { id: "historico", label: "Histórico", tickets: pastTickets },
  ];
  const activeTab = tabs[activeIndex];

  const handleCloseModal = () => {
    setSelectedTicket(null);
    router.refresh();
  };

  const handleTabKeyDown = (event: React.KeyboardEvent) => {
    const last = tabs.length - 1;
    const target = {
      ArrowRight: activeIndex === last ? 0 : activeIndex + 1,
      ArrowLeft: activeIndex === 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;

    event.preventDefault();
    setActiveIndex(target);
    tabRefs.current[target]?.focus();
  };

  return (
    <>
      <div role="tablist" aria-label="Meus ingressos" className="flex flex-wrap gap-2" onKeyDown={handleTabKeyDown}>
        {tabs.map(({ id, label, tickets }, index) => {
          const isSelected = index === activeIndex;
          return (
            <Button
              key={id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`aba-${id}`}
              aria-selected={isSelected}
              aria-controls="painel-ingressos"
              tabIndex={isSelected ? 0 : -1}
              variant={isSelected ? "secondary" : "outline"}
              className="border-2 border-ink px-5"
              onClick={() => setActiveIndex(index)}
            >
              {label} <span className="tabular-nums">({tickets.length})</span>
            </Button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="painel-ingressos"
        aria-labelledby={`aba-${activeTab.id}`}
        tabIndex={activeTab.tickets.length === 0 ? 0 : undefined}
        className="mt-8"
      >
        {activeTab.tickets.length > 0 ? (
          <ul className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {activeTab.tickets.map((ticket) => (
              <li key={ticket.id} className="min-w-0">
                <TicketCard ticket={ticket} onShowQR={setSelectedTicket} onTicketCancelled={() => router.refresh()} />
              </li>
            ))}
          </ul>
        ) : activeIndex === 0 ? (
          <div className="py-8">
            <h2 className="display-section">Nenhum ingresso por aqui</h2>
            <p className="mt-3 max-w-md text-muted">Quando você comprar, o ingresso aparece nesta página.</p>
            <Link href="/" className={buttonClasses({ className: "mt-6" })}>
              Ver eventos
            </Link>
          </div>
        ) : (
          <div className="py-8">
            <h2 className="display-section">Histórico vazio</h2>
            <p className="mt-3 max-w-md text-muted">
              Ingressos utilizados, cancelados e de eventos que já começaram ficam aqui.
            </p>
          </div>
        )}
      </div>

      <Modal isOpen={!!selectedTicket} onClose={handleCloseModal} title="Seu ingresso">
        {selectedTicket && (
          <>
            {selectedTicket.status === "ACTIVE" && (
              <p className="mb-2 text-muted">Mostre o QR code na portaria, com o brilho da tela no máximo.</p>
            )}
            <TicketPass
              ticket={{
                ...selectedTicket,
                qrPayload:
                  selectedTicket.qrPayload || `v1:${selectedTicket.ticketCode}:${selectedTicket.event.id}`,
              }}
              titleAs="h3"
            />
          </>
        )}
      </Modal>
    </>
  );
}
