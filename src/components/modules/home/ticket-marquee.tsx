import Link from "next/link";
import { Bean } from "@/components/ui/bean";

const REPETITIONS = 8;

export function TicketMarquee() {
  return (
    <Link
      href="/events"
      data-surface="cobalt"
      className="block overflow-clip bg-cobalt py-4 text-paper focus-visible:-outline-offset-4"
    >
      <span className="marquee-scroll display flex w-max text-[clamp(2rem,4.5vw,3.5rem)]">
        {Array.from({ length: REPETITIONS }, (_, index) => (
          <span
            key={index}
            aria-hidden={index > 0 || undefined}
            className="flex shrink-0 items-center gap-[0.4em] whitespace-nowrap pr-[0.4em]"
          >
            Garanta seu ingresso
            <Bean outlined className="h-[0.6em] w-[1em] text-coral" />
          </span>
        ))}
      </span>
    </Link>
  );
}
