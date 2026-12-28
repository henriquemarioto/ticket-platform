import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Acesso negado",
  robots: { index: false },
};

export default function ForbiddenPage() {
  return (
    <div className="page-shell flex min-h-[calc(100dvh-4rem)] flex-col items-start justify-center py-16">
      <h1 className="display-page">Acesso negado</h1>
      <p className="mt-4 max-w-md text-lg">
        Sua conta não tem permissão para abrir esta página. Entre com outra conta ou volte para o início.
      </p>
      <Link href="/" className={buttonClasses({ size: "lg", className: "mt-8" })}>
        Voltar ao início
      </Link>
    </div>
  );
}
