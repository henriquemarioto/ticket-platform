import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { buttonClasses } from "@/components/ui/button";

interface FooterLink {
  href: string;
  label: string;
  /** Papel exigido pela página; visitantes também veem o link e passam pelo login. */
  role?: string;
  guestOnly?: true;
  prefetch?: false;
}

const COLUMNS: { title: string; links: FooterLink[]; hiddenFor?: string }[] = [
  {
    title: "Programação",
    hiddenFor: "GATEKEEPER",
    links: [
      { href: "/events?category=SHOW", label: "Shows" },
      { href: "/events?category=FESTIVAL", label: "Festivais" },
      { href: "/events?category=THEATER", label: "Teatro" },
      { href: "/events?category=MOVIE", label: "Cinema" },
    ],
  },
  {
    title: "Sua conta",
    links: [
      { href: "/my-tickets", label: "Meus ingressos", role: "CUSTOMER", prefetch: false },
      { href: "/login", label: "Entrar", guestOnly: true },
      { href: "/register", label: "Criar conta", guestOnly: true },
    ],
  },
  {
    title: "Para quem produz",
    links: [
      { href: "/organizer", label: "Painel do organizador", role: "ORGANIZER", prefetch: false },
      { href: "/gatekeeper", label: "Portaria", role: "GATEKEEPER", prefetch: false },
    ],
  },
];

export function Footer({ role }: { role?: string }) {
  const columns = COLUMNS.filter(({ hiddenFor }) => !role || hiddenFor !== role).map((column) => ({
    ...column,
    links: column.links.filter((link) => !role || (!link.guestOnly && (!link.role || link.role === role))),
  })).filter((column) => column.links.length > 0);

  return (
    <footer data-surface="ink" className="mt-auto bg-ink text-paper">
      <div className="page-shell">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:auto-cols-fr md:grid-flow-col md:grid-cols-[1.4fr] md:py-16">
          <BrandLogo size="lg" className="max-md:col-span-2" />
          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="label-caps text-muted-ink">{title}</p>
              <ul className="mt-2">
                {links.map(({ href, label, prefetch }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={prefetch}
                      className="flex min-h-11 items-center underline-offset-4 hover:underline md:min-h-9"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-col items-start justify-between gap-4 pb-8 text-sm text-muted-ink md:flex-row md:items-center">
          <p>&copy; {new Date().getFullYear()} Ticket Platform</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            Desenvolvido por
            <a
              href="https://paulomarioto.vercel.app"
              target="_blank"
              rel="noopener"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <svg viewBox="0 0 32 32" aria-hidden="true" className="size-6 shrink-0 rounded">
                <path fill="#000" d="M0 0h32v32H0z" />
                <path
                  fill="#fff"
                  d="M6 25V7h4.300L16 15l5.700-8H26v18h-4V13.500L16 22l-6-8.500V25z"
                />
              </svg>
              Paulo Marioto
              <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (abre em outra aba)</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
