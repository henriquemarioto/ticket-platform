"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, buttonClasses } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast";

type UserPayload = {
  id: string;
  email: string;
  role: string;
};

const EVENTS_LINK = { href: "/events", label: "Eventos" };

const LINKS_BY_ROLE: Record<string, { href: string; label: string }[]> = {
  CUSTOMER: [EVENTS_LINK, { href: "/my-tickets", label: "Meus ingressos" }],
  ORGANIZER: [
    EVENTS_LINK,
    { href: "/organizer", label: "Meus eventos" },
    { href: "/organizer/analytics", label: "Resultados" },
  ],
  GATEKEEPER: [{ href: "/gatekeeper", label: "Portaria" }],
};

const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: "Cliente",
  ORGANIZER: "Organizador",
  GATEKEEPER: "Portaria",
};

export function Navbar({ user }: { user: UserPayload | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { success, error } = useToast();

  const links = user ? (LINKS_BY_ROLE[user.role] ?? [EVENTS_LINK]) : [EVENTS_LINK];
  const activeHref = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const closeMenu = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 48rem)");
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeMenu);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeMenu);
    };
  }, [isOpen, closeMenu]);

  const handleLogout = async () => {
    closeMenu();
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error("logout");
      success("Você saiu da sua conta.");
      router.push("/");
      router.refresh();
    } catch {
      error("Não foi possível sair. Tente de novo.");
    }
  };

  return (
    <header
      data-surface="ink"
      className="sticky top-0 z-40 bg-ink text-paper"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
    >
      <div className="page-shell flex h-16 items-center justify-between gap-6">
        <Link
          href={user?.role === "GATEKEEPER" ? "/gatekeeper" : "/"}
          onClick={closeMenu}
          aria-label="Ticket Platform, página inicial"
          className="rounded-sm"
        >
          <BrandLogo size="sm" />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === activeHref ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-3 text-[13px] font-bold uppercase decoration-2 underline-offset-8 hover:underline lg:px-4",
                href === activeHref && "underline"
              )}
            >
              {label}
            </Link>
          ))}
          {user ? (
            <>
              <span className="ml-3 hidden max-w-56 truncate text-[13px] text-muted-ink lg:block" title={user.email}>
                {ROLE_LABELS[user.role]} · {user.email}
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="size-4" aria-hidden="true" />
                Sair
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
                Entrar
              </Link>
              <Link href="/register" className={buttonClasses({ variant: "outline", size: "sm", className: "ml-2" })}>
                Criar conta
              </Link>
            </>
          )}
        </nav>

        <Button
          ref={toggleRef}
          variant="ghost"
          size="icon"
          className="-mr-2 md:hidden"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={isOpen}
          aria-controls="menu-principal"
        >
          {isOpen ? <X className="size-7" aria-hidden="true" /> : <Menu className="size-7" aria-hidden="true" />}
        </Button>
      </div>

      {isOpen && (
        <nav
          id="menu-principal"
          aria-label="Principal"
          className="absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col justify-between gap-10 overflow-y-auto bg-ink px-4 pb-8 pt-8 md:hidden"
        >
          <ul className="flex flex-col gap-2">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={closeMenu}
                  aria-current={href === activeHref ? "page" : undefined}
                  className={cn("display display-page inline-block py-2", href === activeHref && "text-lilac")}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          {user ? (
            <div className="flex flex-col gap-4">
              <p className="break-words text-sm text-muted-ink">
                {ROLE_LABELS[user.role]} · {user.email}
              </p>
              <Button variant="outline" size="lg" onClick={handleLogout}>
                Sair
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Link href="/register" onClick={closeMenu} className={buttonClasses({ variant: "secondary", size: "lg" })}>
                Criar conta
              </Link>
              <Link href="/login" onClick={closeMenu} className={buttonClasses({ variant: "outline", size: "lg" })}>
                Entrar
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
