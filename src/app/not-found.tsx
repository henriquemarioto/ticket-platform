import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section data-surface="lilac" className="bg-lilac text-ink">
      <div className="page-shell flex min-h-[70dvh] flex-col items-start justify-end py-16 lg:py-28">
        <h1 className="display-page max-w-3xl">Página não encontrada</h1>
        <p className="mt-4 max-w-md text-lg">
          O endereço pode ter mudado ou estar incompleto. Confira o link ou volte para o início.
        </p>
        <Link href="/" className={buttonClasses({ size: "lg", className: "mt-8" })}>
          Voltar para o início
        </Link>
      </div>
    </section>
  );
}
