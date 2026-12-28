import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { generateSharePasscode } from "@/lib/crypto";
import { TicketPass } from "@/app/(customer)/my-tickets/_components/ticket-pass";
import { Metadata } from "next";

export async function generateMetadata({ 
  params,
  searchParams,
}: { 
  params: Promise<{ token: string }>;
  searchParams: Promise<{ key?: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const { key } = await searchParams;

  const expectedKey = generateSharePasscode(token);
  if (key !== expectedKey) {
    return { title: "Acesso negado" };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { shareToken: token },
    select: { event: { select: { title: true } } },
  });

  if (!ticket) {
    return { title: "Ingresso não encontrado" };
  }

  return {
    title: `Ingresso: ${ticket.event.title}`,
    description: "Ingresso com QR code para entrada no evento.",
  };
}

export default async function ShareTicketPage({ 
  params,
  searchParams,
}: { 
  params: Promise<{ token: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { token } = await params;
  const { key } = await searchParams;

  const expectedKey = generateSharePasscode(token);
  if (key !== expectedKey) {
    notFound();
  }

  const ticket = await prisma.ticket.findUnique({
    where: { shareToken: token },
    select: {
      ticketCode: true,
      qrPayload: true,
      status: true,
      usedAt: true,
      event: {
        select: {
          title: true,
          locationName: true,
          city: true,
          eventDate: true,
          endDate: true,
          entryStartTime: true,
          status: true,
        },
      },
      sector: { select: { name: true } },
      seat: { select: { row: true, number: true } },
    },
  });

  if (!ticket) {
    notFound();
  }

  return (
    <section className="min-h-[calc(100dvh-4rem)] bg-ink text-paper">
      <div className="mx-auto w-full max-w-lg px-4 py-8 md:py-16">
        <TicketPass ticket={ticket} titleAs="h1" />
        {ticket.status === "ACTIVE" && (
          <p className="mt-6">
            Mostre o QR code na portaria, com o brilho da tela no máximo. Este ingresso vale uma única entrada.
          </p>
        )}
      </div>
    </section>
  );
}
