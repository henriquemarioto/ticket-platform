"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("Aplicação encontrou um erro:", error);
  }, [error]);

  return (
    <section data-surface="lilac" className="bg-lilac text-ink">
      <div className="page-shell flex min-h-[70dvh] flex-col items-start justify-end py-16 lg:py-28">
        <h1 className="display-page max-w-3xl">Algo deu errado</h1>
        <p className="mt-4 max-w-md text-lg">
          Não foi possível carregar esta página. Tente de novo em alguns instantes.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => reset()}>
            Tentar de novo
          </Button>
          <Button variant="outline" size="lg" onClick={() => router.push("/")}>
            Voltar para o início
          </Button>
        </div>
      </div>
    </section>
  );
}
