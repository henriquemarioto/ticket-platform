"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getEventCategoryPluralLabel } from "@/lib/constants/event-categories";

const FILTERS: { key: string; format: (value: string) => string }[] = [
  { key: "category", format: getEventCategoryPluralLabel },
  { key: "city", format: (value) => value },
  { key: "startDate", format: (value) => `De ${formatDay(value)}` },
  { key: "endDate", format: (value) => `Até ${formatDay(value)}` },
  { key: "minPrice", format: (value) => `Mínimo R$ ${value}` },
  { key: "maxPrice", format: (value) => `Máximo R$ ${value}` },
];

function formatDay(value: string) {
  return value.split("-").reverse().join("/");
}

export function ActiveFilterChips() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const chips = FILTERS.flatMap(({ key, format }) => {
    const value = searchParams.get(key);
    return value ? [{ key, label: format(value) }] : [];
  });

  if (chips.length === 0) return null;

  const removeFilters = (keys: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((key) => params.delete(key));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <ul aria-label="Filtros em uso" className="contents">
        {chips.map(({ key, label }) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => removeFilters([key])}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-paper-dim px-4 text-sm font-bold tabular-nums transition-colors duration-150 hover:bg-line"
            >
              <span className="sr-only">Remover filtro: </span>
              {label}
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <Button variant="ghost" size="sm" onClick={() => removeFilters(FILTERS.map(({ key }) => key))}>
        Limpar filtros
      </Button>
    </div>
  );
}
