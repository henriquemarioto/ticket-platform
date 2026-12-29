import { getSession } from "@/lib/auth";
import { listCustomerTickets } from "@/services/ticket.service";
import { redirect } from "next/navigation";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { GraphicShape } from "@/components/ui/graphic-shape";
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
      <header data-surface="ink" className="relative overflow-clip bg-ink text-paper">
        <BackgroundIcons surface="ink" />
        <GraphicShape shape="d" tone="cobalt" className="right-[3%] top-0 w-32 rotate-90 max-md:hidden lg:w-48" />
        <GraphicShape shape="hook" tone="cobalt" className="-right-3 top-3 w-14 md:hidden" />
        <div className="page-shell relative pb-12 pt-20 lg:pb-16 lg:pt-28">
          <h1 className="text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.9]">Meus ingressos</h1>
          <p className="mt-4 max-w-md text-lg">Abra o QR code e mostre na portaria do evento.</p>
        </div>
      </header>
      <div className="page-shell pb-16 pt-8 lg:pb-28 lg:pt-12">
        <TicketTabs upcomingTickets={upcomingTickets} pastTickets={pastTickets} />
      </div>
    </>
  );
}
