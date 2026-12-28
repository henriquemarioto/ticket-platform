import { getSession } from "@/lib/auth";
import { listCustomerTickets } from "@/services/ticket.service";
import { redirect } from "next/navigation";
import { TicketTabs } from "./_components/ticket-tabs";

export const metadata = {
  title: "Meus ingressos",
  description: "Seus ingressos, com QR code para entrada e histórico de eventos.",
};

export default async function MyTicketsPage() {
  const session = await getSession();

  if (!session || session.role !== "CUSTOMER") {
    redirect("/login");
  }

  const { upcomingTickets, pastTickets } = await listCustomerTickets(session.id);

  return (
    <>
      <header className="bg-ink text-paper">
        <div className="page-shell py-12 lg:py-20">
          <h1 className="display-page">Meus ingressos</h1>
          <p className="mt-4 max-w-md text-lg">Abra o QR code e mostre na portaria do evento.</p>
        </div>
      </header>
      <div className="page-shell pb-16 pt-8 lg:pb-28 lg:pt-12">
        <TicketTabs upcomingTickets={upcomingTickets} pastTickets={pastTickets} />
      </div>
    </>
  );
}
