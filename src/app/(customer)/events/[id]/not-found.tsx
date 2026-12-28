import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function EventNotFound() {
  return (
    <section data-surface="lilac" className="bg-lilac text-ink">
      <div className="page-shell flex min-h-[70dvh] flex-col items-start justify-end py-16 lg:py-28">
        <h1 className="display-page max-w-3xl">Evento não encontrado</h1>
        <p className="mt-4 max-w-md text-lg">
          Este evento não existe ou não está mais disponível. Veja o que ainda está em cartaz.
        </p>
        <Link href="/events" className={buttonClasses({ size: "lg", className: "mt-8" })}>
          Ver eventos
        </Link>
      </div>
    </section>
  );
}
