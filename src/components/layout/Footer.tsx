import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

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
        <p className="pb-8 text-sm text-muted-ink">&copy; {new Date().getFullYear()} Ticket Platform</p>
      </div>
    </footer>
  );
}
