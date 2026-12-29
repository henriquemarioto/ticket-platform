"use client";

import * as React from "react";
import Link from "next/link";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { ExternalCatalogModal, CatalogItem } from "@/components/modules/events/ExternalCatalogModal";
import {
  CatalogImport,
  EventFormFields,
  FormSection,
} from "@/components/modules/organizer/event-form-fields";
import { AlertCircle, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { createEventSchema, MIN_DESCRIPTION_LENGTH } from "@/lib/validations/events";
import { BRAZIL_STATES } from "@/lib/constants/brazil-states";
import { formatToDatetimeLocal, parseDatetimeLocalToISO } from "@/lib/utils/date-formatters";
import { useRouter } from "next/navigation";

type SectorState = {
  id: string; // apenas local para o react key
  name: string;
  type: "GENERAL_ADMISSION" | "NUMBERED_SEATS";
  price: string;
  totalCapacity: string;
  rowsStr: string;
  seatsPerRow: string;
};

export default function CreateEventPage() {
  const router = useRouter();
  const { success, warning, error: toastError } = useToast();

  const [modalProvider, setModalProvider] = React.useState<"TMDB" | "TICKETMASTER" | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Form State
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("SHOW");
  const [description, setDescription] = React.useState("");
  const [externalId, setExternalId] = React.useState<string>();
  const [bannerUrl, setBannerUrl] = React.useState("");
  const [locationName, setLocationName] = React.useState("");
  const [street, setStreet] = React.useState("");
  const [number, setNumber] = React.useState("");
  const [neighborhood, setNeighborhood] = React.useState("");
  const [cityName, setCityName] = React.useState("");
  const [stateUf, setStateUf] = React.useState("");
  const [eventDate, setEventDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [entryStartTime, setEntryStartTime] = React.useState("");
  const [isEntryAutoFilled, setIsEntryAutoFilled] = React.useState(true);
  const [isAdult, setIsAdult] = React.useState(false);
  
  const [sectors, setSectors] = React.useState<SectorState[]>([]);

  const handleEventDateChange = (val: string) => {
    setEventDate(val);
    const eventStart = parseDatetimeLocalToISO(val);
    if (eventStart && (!entryStartTime || isEntryAutoFilled)) {
      const suggested = new Date(eventStart).getTime() - 30 * 60 * 1000;
      setEntryStartTime(formatToDatetimeLocal(suggested));
      setIsEntryAutoFilled(true);
    }
  };

  const handleEntryStartTimeChange = (val: string) => {
    setEntryStartTime(val);
    setIsEntryAutoFilled(false);
  };

  const handleSelectFromCatalog = (item: CatalogItem) => {
    setTitle(item.title);
    setCategory(item.category);
    setExternalId(item.externalId);
    const importedDescription = item.overview || item.genre;
    if (importedDescription) {
      setDescription(importedDescription);
      if (importedDescription.length < MIN_DESCRIPTION_LENGTH) {
        const message = `A sinopse importada tem ${importedDescription.length} caracteres. Complete até pelo menos ${MIN_DESCRIPTION_LENGTH} para publicar.`;
        setErrors((prev) => ({ ...prev, description: message }));
        warning(message);
      }
    }
    if (item.bannerUrl || item.posterUrl) {
      setBannerUrl(item.bannerUrl || item.posterUrl || "");
    }
    if (item.suggestedLocation) {
      const parts = item.suggestedLocation.split(/[,-]/).map(p => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        setLocationName(parts[0]);
        setCityName(parts[1]);
        const maybeUf = parts[2].toUpperCase();
        if (BRAZIL_STATES.some(s => s.uf === maybeUf)) {
          setStateUf(maybeUf);
        } else {
          setStateUf("");
        }
      } else if (parts.length === 2) {
        const maybeUf = parts[1].toUpperCase();
        if (BRAZIL_STATES.some(s => s.uf === maybeUf)) {
          setCityName(parts[0]);
          setStateUf(maybeUf);
        } else {
          setLocationName(parts[0]);
          setCityName(parts[1]);
        }
      } else {
        setLocationName(item.suggestedLocation);
      }
    }
  };

  const addSector = () => {
    setSectors([
      ...sectors,
      { id: Date.now().toString(), name: "", type: "GENERAL_ADMISSION", price: "", totalCapacity: "", rowsStr: "", seatsPerRow: "" }
    ]);
  };

  const removeSector = (id: string) => {
    setSectors(sectors.filter(s => s.id !== id));
  };

  const updateSector = (id: string, field: keyof SectorState, value: string) => {
    setSectors(sectors.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const calculateNumberedSeats = (rowsStr: string, seatsPerRow: string) => {
    if (!rowsStr || !seatsPerRow) return 0;
    const rows = rowsStr.toUpperCase().split(",").map(r => r.trim()).filter(Boolean);
    return rows.length * (parseInt(seatsPerRow) || 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsSubmitting(true);

    const city = cityName.trim() && stateUf.trim() ? `${cityName.trim()}, ${stateUf.trim()}` : cityName.trim();

    // Prepare payload
    const payload = {
      title,
      description,
      category,
      bannerUrl,
      locationName,
      street,
      number,
      neighborhood,
      city,
      eventDate: parseDatetimeLocalToISO(eventDate),
      endDate: parseDatetimeLocalToISO(endDate),
      entryStartTime: parseDatetimeLocalToISO(entryStartTime),
      isAdult,
      externalId,
      sectors: sectors.map(s => ({
        name: s.name,
        type: s.type,
        price: parseFloat(s.price),
        totalCapacity: s.type === "GENERAL_ADMISSION" ? parseInt(s.totalCapacity) : undefined,
        rows: s.type === "NUMBERED_SEATS" ? s.rowsStr.toUpperCase().split(",").map(r => r.trim()).filter(Boolean) : undefined,
        seatsPerRow: s.type === "NUMBERED_SEATS" ? parseInt(s.seatsPerRow) : undefined,
      }))
    };

    const validation = createEventSchema.safeParse(payload);
    
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach(issue => {
        // O erro de uma fileira aparece no campo de fileiras do setor.
        const path = issue.path.slice(0, 3).join(".");
        fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      toastError("Corrija os erros no formulário antes de continuar.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        success("Evento publicado com sucesso!");
        router.push("/organizer");
      } else {
        toastError(data.error || "Falha ao criar o evento.");
      }
    } catch {
      toastError("Erro de conexão ao tentar criar o evento.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-shell py-8 md:py-12">
      <Link href="/organizer" className={buttonClasses({ variant: "ghost", size: "sm", className: "-ml-4" })}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Meus eventos
      </Link>
      <h1 className="display-page mb-10 mt-4">Criar evento</h1>

      <CatalogImport onOpen={setModalProvider} />

      <form onSubmit={handleSubmit}>
        <EventFormFields
          values={{
            title,
            category,
            description,
            bannerUrl,
            eventDate,
            endDate,
            entryStartTime,
            locationName,
            cityName,
            stateUf,
            street,
            number,
            neighborhood,
          }}
          onChange={{
            title: setTitle,
            category: setCategory,
            description: setDescription,
            bannerUrl: setBannerUrl,
            eventDate: handleEventDateChange,
            endDate: setEndDate,
            entryStartTime: handleEntryStartTimeChange,
            locationName: setLocationName,
            cityName: setCityName,
            stateUf: setStateUf,
            street: setStreet,
            number: setNumber,
            neighborhood: setNeighborhood,
          }}
          isAdult={isAdult}
          onIsAdultChange={setIsAdult}
          errors={errors}
          minDate={formatToDatetimeLocal(new Date())}
        />

        <FormSection
          title="Setores e ingressos"
          description="Cada setor tem seu preço e sua lotação. O evento precisa de pelo menos um."
        >
          {errors["sectors"] && (
            <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-danger">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {errors["sectors"]}
            </p>
          )}

          {sectors.length > 0 && (
            <ul className="divide-y divide-line">
              {sectors.map((sector, index) => (
                <li key={sector.id} className="space-y-6 py-8 first:pt-0">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-bold">Setor {index + 1}</h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSector(sector.id)}
                      aria-label={`Remover setor ${index + 1}`}
                      className="-mr-4 text-danger"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Remover
                    </Button>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <Input
                      label="Nome do setor"
                      value={sector.name}
                      onChange={(e) => updateSector(sector.id, "name", e.target.value)}
                      placeholder="Ex: Pista Premium"
                      error={errors[`sectors.${index}.name`]}
                    />
                    <Input
                      label="Preço do ingresso (R$)"
                      type="number"
                      step="0.01"
                      value={sector.price}
                      onChange={(e) => updateSector(sector.id, "price", e.target.value)}
                      placeholder="150.00"
                      error={errors[`sectors.${index}.price`]}
                    />
                    <Select
                      label="Tipo de lugar"
                      value={sector.type}
                      onChange={(e) => updateSector(sector.id, "type", e.target.value)}
                      error={errors[`sectors.${index}.type`]}
                    >
                      <option value="GENERAL_ADMISSION">Pista, sem lugar marcado</option>
                      <option value="NUMBERED_SEATS">Assentos numerados</option>
                    </Select>
                    {sector.type === "GENERAL_ADMISSION" ? (
                      <Input
                        label="Lotação"
                        type="number"
                        value={sector.totalCapacity}
                        onChange={(e) => updateSector(sector.id, "totalCapacity", e.target.value)}
                        placeholder="Ex: 1000"
                        error={errors[`sectors.${index}.totalCapacity`]}
                      />
                    ) : (
                      <>
                        <Input
                          label="Assentos por fileira"
                          type="number"
                          value={sector.seatsPerRow}
                          onChange={(e) => updateSector(sector.id, "seatsPerRow", e.target.value)}
                          placeholder="Ex: 10"
                          error={errors[`sectors.${index}.seatsPerRow`]}
                        />
                        <div className="sm:col-span-2">
                          <Input
                            label="Letras das fileiras, separadas por vírgula"
                            value={sector.rowsStr}
                            onChange={(e) => updateSector(sector.id, "rowsStr", e.target.value.toUpperCase())}
                            placeholder="Ex: A, B, C, D"
                            error={errors[`sectors.${index}.rows`]}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {sector.type === "NUMBERED_SEATS" &&
                    sector.rowsStr &&
                    sector.seatsPerRow &&
                    parseInt(sector.seatsPerRow) > 0 && (
                      <SeatMapPreview
                        rowsStr={sector.rowsStr}
                        seatsPerRow={parseInt(sector.seatsPerRow)}
                        total={calculateNumberedSeats(sector.rowsStr, sector.seatsPerRow)}
                      />
                    )}
                </li>
              ))}
            </ul>
          )}

          <Button type="button" variant="outline" onClick={addSector}>
            <Plus className="size-4" aria-hidden="true" />
            Adicionar setor
          </Button>
        </FormSection>

        <div className="flex border-t border-line pt-8 sm:justify-end">
          <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
            Publicar evento
          </Button>
        </div>
      </form>

      <ExternalCatalogModal
        isOpen={modalProvider !== null}
        onClose={() => setModalProvider(null)}
        provider={modalProvider || "TMDB"}
        onSelect={handleSelectFromCatalog}
      />
    </div>
  );
}

function SeatMapPreview({ rowsStr, seatsPerRow, total }: { rowsStr: string; seatsPerRow: number; total: number }) {
  const rows = rowsStr.toUpperCase().split(",").map(r => r.trim()).filter(Boolean);

  return (
    <div className="rounded-block bg-paper-dim p-4">
      <p className="text-sm">
        <strong className="tabular-nums">{total} assentos</strong>{" "}
        <span className="text-muted">neste setor. Prévia do mapa:</span>
      </p>
      <div role="group" aria-label="Prévia do mapa de assentos" tabIndex={0} className="mt-4 overflow-x-auto pb-2">
        <div aria-hidden="true" className="mx-auto flex w-max flex-col gap-2">
          <div className="label-caps mb-4 rounded-field bg-ink py-2 text-center text-paper">Palco</div>
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-2 text-xs tabular-nums">
              <span className="min-w-6 font-bold">{row}</span>
              {Array.from({ length: Math.min(seatsPerRow, 50) }, (_, i) => (
                <span
                  key={i}
                  className="flex size-8 items-center justify-center rounded-field border border-line bg-paper text-muted"
                >
                  {i + 1}
                </span>
              ))}
              {seatsPerRow > 50 && <span className="px-2 text-muted">...</span>}
              <span className="min-w-6 text-right font-bold">{row}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
