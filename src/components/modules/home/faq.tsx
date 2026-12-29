import { Minus, Plus } from "lucide-react";
import { GraphicShape } from "@/components/ui/graphic-shape";
import { Reveal } from "@/components/ui/reveal";

const QUESTIONS = [
  {
    question: "Como recebo meu ingresso?",
    answer:
      "Assim que o pagamento é aprovado, o ingresso com QR Code aparece em Meus ingressos. Na entrada, mostre o código na tela do celular.",
  },
  {
    question: "Por quanto tempo meu lugar fica reservado?",
    answer: "Por 10 minutos a partir da reserva. Depois disso, ele volta a ficar disponível para outras pessoas.",
  },
  {
    question: "Quantos ingressos posso comprar de uma vez?",
    answer: "Até 6 por compra.",
  },
  {
    question: "Comprei para outra pessoa. Como envio o ingresso?",
    answer:
      "Em Meus ingressos, use Compartilhar e mande o link. Quem recebe vê o QR Code sem precisar de conta. Cada ingresso vale uma única entrada.",
  },
  {
    question: "Posso cancelar minha compra?",
    answer: "Sim, até o início do evento, se o ingresso ainda não foi usado. Cancele em Meus ingressos.",
  },
  {
    question: "O pagamento é de verdade?",
    answer:
      "Não. Este site é uma demonstração: nada é cobrado e os ingressos não valem para eventos reais. Contas e compras são apagadas a cada 3 dias.",
  },
];

export function Faq() {
  return (
    <section id="duvidas" aria-labelledby="duvidas-titulo" className="relative overflow-clip">
      <GraphicShape shape="d" tone="lilac" className="drift -left-[3vw] top-24 hidden w-[12vw] lg:block" />
      <GraphicShape shape="hook" tone="cobalt" className="drift bottom-24 right-[2vw] hidden w-[10vw] lg:block xl:right-[3vw] xl:w-[12vw]" />
      <div className="page-shell relative max-w-3xl py-16 lg:py-28">
        <Reveal>
          <h2 id="duvidas-titulo" className="display-page text-center">
            Dúvidas frequentes
          </h2>
        </Reveal>
        <div className="mt-10">
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question} name="duvidas" className="group border-b border-ink">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-3 text-lg font-bold leading-snug [&::-webkit-details-marker]:hidden">
                {question}
                <Plus aria-hidden="true" className="size-7 shrink-0 text-cobalt group-open:hidden" />
                <Minus aria-hidden="true" className="hidden size-7 shrink-0 text-cobalt group-open:block" />
              </summary>
              <p className="max-w-[65ch] pb-6 pt-2">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
