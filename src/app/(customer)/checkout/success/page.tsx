import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getApprovedOrder } from "@/services/checkout.service";
import { formatCurrency } from "@/lib/utils/currency";
import { buttonClasses } from "@/components/ui/button";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { orderId } = await searchParams;
  const order = typeof orderId === "string" ? await getApprovedOrder(orderId, session.id) : null;

  if (!order) {
    return (
      <section className="page-shell py-16 lg:py-28">
        <h1 className="display-page max-w-3xl">Pedido não encontrado</h1>
        <p className="mt-4 max-w-md text-lg text-muted">
          Não encontramos uma compra aprovada com este número na sua conta. Suas compras concluídas estão em
          Meus ingressos.
        </p>
        <Link href="/my-tickets" className={buttonClasses({ size: "lg", className: "mt-8" })}>
          Ver meus ingressos
        </Link>
      </section>
    );
  }

  const ticketCount = order._count.tickets;

  return (
    <section data-surface="lilac" className="bg-lilac text-ink">
      <div className="page-shell flex min-h-[70dvh] flex-col items-start justify-end py-16 lg:py-28">
        <CircleCheck className="size-14 lg:size-20" aria-hidden="true" />
        <h1 className="display-page mt-6 max-w-3xl">Compra confirmada</h1>
        <p className="mt-4 max-w-md text-lg">
          {ticketCount === 1
            ? "Seu ingresso já está na sua conta. Apresente o QR Code na entrada."
            : `Seus ${ticketCount} ingressos já estão na sua conta. Apresente o QR Code de cada um na entrada.`}
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/my-tickets" className={buttonClasses({ size: "lg" })}>
            {ticketCount === 1 ? "Ver meu ingresso" : "Ver meus ingressos"}
          </Link>
          <Link href="/events" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Ver outros eventos
          </Link>
        </div>
        <dl className="mt-12 flex w-full flex-wrap gap-x-12 gap-y-4 border-t border-ink pt-6">
          <div>
            <dt className="text-sm">Total</dt>
            <dd className="font-bold tabular-nums">{formatCurrency(order.totalAmount)}</dd>
          </div>
          <div>
            <dt className="text-sm">Número do pedido</dt>
            <dd className="break-all font-bold">{order.id}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
