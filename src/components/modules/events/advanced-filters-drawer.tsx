"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

const FILTER_KEYS = ["city", "startDate", "endDate", "minPrice", "maxPrice"];

export function AdvancedFiltersDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);

  const currentValue = (key: string) => searchParams.get(key) ?? "";
  const activeCount = FILTER_KEYS.filter(currentValue).length;

  const updateFilters = (getValue: (key: string) => string) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of FILTER_KEYS) {
      const value = getValue(key);
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setIsOpen(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    updateFilters((key) => String(values.get(key) ?? ""));
  };

  return (
    <>
      <Button
        variant={activeCount > 0 ? "secondary" : "outline"}
        className={activeCount > 0 ? "shrink-0 px-4" : "shrink-0 bg-paper px-4"}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Filtros
        {activeCount > 0 && (
          <span className="tabular-nums">
            ({activeCount}
            <span className="sr-only"> em uso</span>)
          </span>
        )}
      </Button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Filtros">
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input name="city" label="Cidade" defaultValue={currentValue("city")} />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
            <Input name="startDate" type="date" label="De" defaultValue={currentValue("startDate")} />
            <Input name="endDate" type="date" label="Até" defaultValue={currentValue("endDate")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              name="minPrice"
              type="number"
              inputMode="decimal"
              step="any"
              label="Preço mínimo (R$)"
              defaultValue={currentValue("minPrice")}
            />
            <Input
              name="maxPrice"
              type="number"
              inputMode="decimal"
              step="any"
              label="Preço máximo (R$)"
              defaultValue={currentValue("maxPrice")}
            />
          </div>
          <div className="mt-2 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => updateFilters(() => "")}>
              Limpar
            </Button>
            <Button type="submit" className="flex-1">
              Ver eventos
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
