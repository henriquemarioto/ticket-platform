import Link from "next/link";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { Bean } from "@/components/ui/bean";

interface Shortcut {
  href: string;
  label: string;
  prefetch?: false;
}

const EVENTS: Shortcut = { href: "/events", label: "Eventos" };
const MY_TICKETS: Shortcut = { href: "/my-tickets", label: "Meus ingressos", prefetch: false };

const GUEST_SHORTCUTS: Shortcut[] = [EVENTS, MY_TICKETS, { href: "/register", label: "Criar conta" }];

const ROLE_SHORTCUTS: Record<string, Shortcut[]> = {
  CUSTOMER: [EVENTS, MY_TICKETS],
  ORGANIZER: [
    EVENTS,
    { href: "/organizer", label: "Meus eventos", prefetch: false },
    { href: "/organizer/analytics", label: "Resultados", prefetch: false },
  ],
};

export function HomeClosing({ role }: { role?: string }) {
  const shortcuts = (role && ROLE_SHORTCUTS[role]) || GUEST_SHORTCUTS;

  return (
    <nav aria-label="Atalhos" data-surface="lilac" className="relative overflow-clip rounded-t-3xl bg-lilac py-16 text-ink lg:py-24">
      <BackgroundIcons surface="lilac" />
      <div className="page-shell relative flex flex-col items-center gap-6 md:flex-row md:justify-center">
        {shortcuts.map(({ href, label, prefetch }) => (
          <Link
            key={href}
            href={href}
            prefetch={prefetch}
            className="relative flex aspect-[180/100] w-60 min-w-0 items-center justify-center rounded-full px-6 text-center duration-200 ease-out motion-safe:transition-transform motion-safe:hover:scale-104 md:w-full md:max-w-80"
          >
            <Bean className="absolute inset-0 size-full text-sky" />
            <span className="display relative text-2xl lg:text-3xl">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
