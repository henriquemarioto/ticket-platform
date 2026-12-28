"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonClasses } from "@/components/ui/button";
import { ExternalCatalogModal, CatalogItem } from "@/components/modules/events/ExternalCatalogModal";
import { CatalogImport, EventFormFields } from "@/components/modules/organizer/event-form-fields";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { BRAZIL_STATES } from "@/lib/constants/brazil-states";
import { getBannerUrlError, MIN_DESCRIPTION_LENGTH, updateEventSchema } from "@/lib/validations/events";
import { formatToDatetimeLocal, parseDatetimeLocalToISO } from "@/lib/utils/date-formatters";

export interface EditEventInitialData {
  title: string;
  category: "SHOW" | "MOVIE" | "THEATER" | "FESTIVAL";
  description: string;
  bannerUrl: string;
  eventDate: string; // YYYY-MM-DDTHH:mm
  endDate?: string | null; // YYYY-MM-DDTHH:mm
  entryStartTime: string; // YYYY-MM-DDTHH:mm
  locationName: string;
  street?: string | null;
  number?: string | null;
  neighborhood?: string | null;
  cityName: string;
  stateUf: string;
  isAdult: boolean;
}

interface EditEventFormProps {
  eventId: string;
  initialData: EditEventInitialData;
}

export function EditEventForm({ eventId, initialData }: EditEventFormProps) {
  const router = useRouter();
  const { success, warning, error: toastError } = useToast();

  const [modalProvider, setModalProvider] = React.useState<"TMDB" | "TICKETMASTER" | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Form State
  const [title, setTitle] = React.useState(initialData.title || "");
  const [category, setCategory] = React.useState(initialData.category || "SHOW");
  const [description, setDescription] = React.useState(initialData.description || "");
  const [externalId, setExternalId] = React.useState<string>();
  const [bannerUrl, setBannerUrl] = React.useState(initialData.bannerUrl || "");
  const [locationName, setLocationName] = React.useState(initialData.locationName || "");
  const [street, setStreet] = React.useState(initialData.street || "");
  const [number, setNumber] = React.useState(initialData.number || "");
  const [neighborhood, setNeighborhood] = React.useState(initialData.neighborhood || "");
  const [cityName, setCityName] = React.useState(initialData.cityName || "");
  const [stateUf, setStateUf] = React.useState(initialData.stateUf || "");
  const [eventDate, setEventDate] = React.useState(initialData.eventDate || "");
  const [endDate, setEndDate] = React.useState(initialData.endDate || "");
  const [entryStartTime, setEntryStartTime] = React.useState(initialData.entryStartTime || "");
  const [isEntryAutoFilled, setIsEntryAutoFilled] = React.useState(false);
  const [isAdult, setIsAdult] = React.useState(initialData.isAdult || false);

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
      const parts = item.suggestedLocation.split(/[,-]/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        setLocationName(parts[0]);
        setCityName(parts[1]);
        const maybeUf = parts[2].toUpperCase();
        if (BRAZIL_STATES.some((s) => s.uf === maybeUf)) {
          setStateUf(maybeUf);
        } else {
          setStateUf("");
        }
      } else if (parts.length === 2) {
        const maybeUf = parts[1].toUpperCase();
        if (BRAZIL_STATES.some((s) => s.uf === maybeUf)) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const city = cityName.trim() && stateUf.trim() ? `${cityName.trim()}, ${stateUf.trim()}` : cityName.trim();

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      bannerUrl: bannerUrl.trim(),
      locationName: locationName.trim(),
      street: street.trim(),
      number: number.trim(),
      neighborhood: neighborhood.trim(),
      city,
      eventDate: parseDatetimeLocalToISO(eventDate),
      endDate: parseDatetimeLocalToISO(endDate),
      entryStartTime: parseDatetimeLocalToISO(entryStartTime),
      isAdult,
      externalId,
    };

    const validation = updateEventSchema.safeParse(payload);

    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        const path = issue.path.join(".");
        fieldErrors[path] = issue.message;
      });
      if (fieldErrors["city"]) {
        if (!cityName.trim()) fieldErrors["cityName"] = "Cidade é obrigatória.";
        if (!stateUf.trim()) fieldErrors["stateUf"] = "UF (Estado) é obrigatório.";
      }
      setErrors(fieldErrors);
      toastError("Corrija os erros no formulário antes de continuar.");
      return;
    }

    const bannerError = getBannerUrlError(validation.data.bannerUrl, initialData.bannerUrl);
    if (bannerError) {
      setErrors({ bannerUrl: bannerError });
      toastError("Corrija os erros no formulário antes de continuar.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const data = await res.json();

      if (res.ok && (data.success || data.event)) {
        success("Evento atualizado com sucesso!");
        router.push("/organizer");
        router.refresh();
      } else {
        toastError(data.error || "Falha ao atualizar o evento.");
      }
    } catch {
      toastError("Erro de conexão ao tentar atualizar o evento.");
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
      <h1 className="display-page mb-10 mt-4">Editar evento</h1>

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
            category: (value) => setCategory(value as EditEventInitialData["category"]),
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
        />

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-8 sm:flex-row sm:justify-end">
          <Link href="/organizer" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Cancelar
          </Link>
          <Button type="submit" size="lg" loading={isSubmitting}>
            Salvar alterações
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
