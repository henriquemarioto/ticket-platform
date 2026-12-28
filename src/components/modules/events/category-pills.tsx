"use client";

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { EventCategoryEnum, EVENT_CATEGORY_PLURAL_LABELS } from "@/lib/constants/event-categories";

const CATEGORIES = [
  { value: "", label: "Todos" },
  { value: EventCategoryEnum.SHOW, label: EVENT_CATEGORY_PLURAL_LABELS[EventCategoryEnum.SHOW] },
  { value: EventCategoryEnum.MOVIE, label: EVENT_CATEGORY_PLURAL_LABELS[EventCategoryEnum.MOVIE] },
  { value: EventCategoryEnum.THEATER, label: EVENT_CATEGORY_PLURAL_LABELS[EventCategoryEnum.THEATER] },
  { value: EventCategoryEnum.FESTIVAL, label: EVENT_CATEGORY_PLURAL_LABELS[EventCategoryEnum.FESTIVAL] },
];

export function CategoryPills() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const currentCategory = searchParams.get("category") || "";

  const getCategoryHref = (catValue: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (catValue) {
      params.set("category", catValue);
    } else {
      params.delete("category");
    }
    const queryString = params.toString();
    if (pathname === "/" && !catValue && !params.get("q")) {
      return "/";
    }
    return queryString ? `/events?${queryString}` : "/events";
  };

  return (
    <nav aria-label="Filtrar por categoria">
      <ul className="flex flex-wrap gap-1.5 md:gap-2">
        {CATEGORIES.map(({ value, label }) => {
          const isActive = currentCategory === value;
          return (
            <li key={value}>
              <Link
                href={getCategoryHref(value)}
                prefetch={true}
                aria-current={isActive ? "true" : undefined}
                className={buttonClasses({
                  variant: isActive ? "secondary" : "outline",
                  size: "sm",
                  className: isActive ? "max-md:px-3 max-md:text-xs" : "bg-paper max-md:px-3 max-md:text-xs",
                })}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
