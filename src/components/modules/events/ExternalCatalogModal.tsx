"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { EventPhoto } from "@/components/ui/event-photo";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Search } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export interface CatalogItem {
  externalId: string;
  title: string;
  originalTitle?: string;
  overview?: string;
  releaseDate?: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  category: "SHOW" | "MOVIE" | "THEATER" | "FESTIVAL";
  genre?: string;
  bannerUrl?: string | null;
  suggestedLocation?: string;
}

interface ExternalCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: "TMDB" | "TICKETMASTER";
  onSelect: (item: CatalogItem) => void;
}

export function ExternalCatalogModal({ isOpen, onClose, provider, onSelect }: ExternalCatalogModalProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [search, setSearch] = React.useState<{ term: string; results: CatalogItem[] } | null>(null);
  const { warning, error } = useToast();

  const term = useDebouncedValue(searchTerm, 400).trim();
  const isLoading = term !== "" && search?.term !== term;
  const results = term !== "" && search?.term === term ? search.results : [];

  const handleClose = () => {
    setSearchTerm("");
    setSearch(null);
    onClose();
  };

  React.useEffect(() => {
    if (!term) return;
    let ignore = false;

    const fetchResults = async () => {
      const url =
        provider === "TMDB"
          ? `/api/external-catalog/tmdb?query=${encodeURIComponent(term)}`
          : `/api/external-catalog/ticketmaster?keyword=${encodeURIComponent(term)}`;
      let results: CatalogItem[] = [];

      try {
        const res = await fetch(url);
        const data = await res.json();
        if (ignore) return;

        if (data.success) {
          results = data.results || [];
          if (data.provider.includes("MOCK")) warning("A busca está mostrando resultados de exemplo.");
        } else {
          error(data.error || "Erro ao buscar resultados.");
        }
      } catch {
        if (!ignore) error("Não foi possível conectar ao servidor.");
      }
      if (!ignore) setSearch({ term, results });
    };

    fetchResults();
    return () => {
      ignore = true;
    };
  }, [term, provider, warning, error]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={provider === "TMDB" ? "Buscar filme" : "Buscar show"}
      className="max-w-2xl"
    >
      <Input
        label={provider === "TMDB" ? "Nome do filme no TMDb" : "Nome do show ou artista na Ticketmaster"}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        icon={<Search />}
        autoFocus
      />

      <div className="mt-4 min-h-72" aria-busy={isLoading}>
        {isLoading ? (
          <div className="divide-y divide-line">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex gap-4 py-4">
                <Skeleton className="h-24 w-16" />
                <div className="flex-1 space-y-2 py-1">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : results.length > 0 ? (
          <ul className="divide-y divide-line">
            {results.map((item) => (
              <li key={item.externalId}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    handleClose();
                  }}
                  className="flex w-full gap-4 rounded-field py-4 text-left transition-colors duration-150 hover:bg-paper-dim focus-visible:-outline-offset-2"
                >
                  <span className="relative h-24 w-16 shrink-0 overflow-hidden rounded-field">
                    <EventPhoto
                      src={(provider === "TMDB" ? item.posterUrl : item.bannerUrl) ?? null}
                      title={item.title}
                      sizes="64px"
                      fallbackClassName="hidden!"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{item.title}</span>
                    <span className="block text-sm text-muted">
                      {[item.releaseDate?.slice(0, 4), item.genre].filter(Boolean).join(" · ")}
                    </span>
                    {(item.overview || item.suggestedLocation) && (
                      <span className="mt-1 line-clamp-2 text-sm text-muted">
                        {item.overview || item.suggestedLocation}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="py-4 text-muted">
            {term !== ""
              ? `Nada encontrado para “${term}”. Tente outro nome ou preencha os campos manualmente.`
              : "Os resultados aparecem aqui enquanto você digita."}
          </p>
        )}
      </div>
    </Modal>
  );
}
