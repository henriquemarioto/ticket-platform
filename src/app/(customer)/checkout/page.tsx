import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import CheckoutClient from "./CheckoutClient";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession();
  
  if (!session) {
    redirect("/login?returnUrl=/checkout");
  }

  if (session.role === "ORGANIZER") {
    redirect("/organizer");
  }

  if (session.role === "GATEKEEPER") {
    redirect("/gatekeeper");
  }

  const { reservationId } = await searchParams;

  if (!reservationId || typeof reservationId !== "string") {
    redirect("/");
  }

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    select: {
      id: true,
      userId: true,
      eventId: true,
      status: true,
      expiresAt: true,
      event: { select: { title: true } },
      items: {
        select: {
          id: true,
          quantity: true,
          unitPrice: true,
          sector: { select: { name: true } },
          seat: { select: { row: true, number: true } },
        },
      },
    },
  });

  if (!reservation || reservation.userId !== session.id) {
    redirect("/");
  }

  if (reservation.status === "COMPLETED") {
    redirect("/my-tickets");
  }

  const totalAmount = reservation.items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );

  return (
    <div className="page-shell pb-16 pt-10 lg:pb-28 lg:pt-16">
      <div className="mx-auto max-w-2xl">
        <h1 className="display-page">Finalizar compra</h1>
        <CheckoutClient
          reservationId={reservation.id}
          eventId={reservation.eventId}
          isReleased={reservation.status !== "PENDING"}
          expiresAt={reservation.expiresAt.toISOString()}
          totalAmount={totalAmount}
          items={reservation.items}
          eventName={reservation.event.title}
        />
      </div>
    </div>
  );
}
