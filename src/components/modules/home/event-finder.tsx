import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EVENT_CATEGORIES_OPTIONS, getEventCategoryPluralLabel } from "@/lib/constants/event-categories";

export function EventFinder() {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <Form action="/events" role="search" className="flex w-full items-end gap-2 lg:max-w-md">
        <Input name="q" type="search" label="Buscar por nome, cidade ou local" icon={<Search />} />
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </Form>
      <nav aria-label="Categorias">
        <ul className="flex flex-wrap gap-1.5 md:gap-2">
          {EVENT_CATEGORIES_OPTIONS.map(({ value }) => (
            <li key={value}>
              <Link href={`/events?category=${value}`} className={buttonClasses({ variant: "outline", size: "sm", className: "bg-paper max-md:px-3 max-md:text-xs" })}>
                {getEventCategoryPluralLabel(value)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
