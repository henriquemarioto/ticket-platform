import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";
import { BackgroundIcons } from "@/components/ui/background-icons";

export function HomeClosing({ eventCount }: { eventCount: number }) {
  return (
    <section data-surface="ink" className="relative overflow-clip bg-ink text-paper">
      <BackgroundIcons surface="ink" />
      <GraphicShape shape="d" tone="lilac" className="drift right-6 top-0 w-36 rotate-90 md:right-[6%] md:w-60 lg:w-96" />
      <div className="page-shell relative border-b border-smoke pb-16 pt-48 md:py-28">
        <Reveal className="md:max-w-[58%] lg:max-w-[50%]">
          <h2 className="text-[clamp(3rem,7vw,6rem)] leading-[0.98]">
            {eventCount === 1 ? "1 evento na agenda" : `${eventCount} eventos na agenda`}
          </h2>
        </Reveal>
        <p className="mt-5 max-w-md text-lg">Filtre por data, cidade e preço no catálogo completo.</p>
        <Link href="/events" className={buttonClasses({ size: "lg", className: "mt-8" })}>
          Ver todos os eventos
        </Link>
      </div>
    </section>
  );
}
