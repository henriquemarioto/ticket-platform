"use client";

import * as React from "react";
import { Film, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventPhoto } from "@/components/ui/event-photo";
import { Input, Select, Textarea } from "@/components/ui/input";
import { BRAZIL_STATES } from "@/lib/constants/brazil-states";
import { EVENT_CATEGORIES_OPTIONS } from "@/lib/constants/event-categories";
import { isAllowedImageUrl } from "@/lib/constants/image-hosts";
import { MIN_DESCRIPTION_LENGTH } from "@/lib/validations/events";

interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function FormSection({ title, description, children }: FormSectionProps) {
  const titleId = React.useId();

  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-6 border-t border-line py-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12"
    >
      <div>
        <h2 id={titleId} className="text-2xl">
          {title}
        </h2>
        {description && <p className="mt-2 max-w-[65ch] text-sm text-muted">{description}</p>}
      </div>
      <div className="min-w-0 space-y-6">{children}</div>
    </section>
  );
}

function WithHint({ id, hint, children }: { id: string; hint: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      {children}
      <p id={id} className="mt-1.5 text-sm tabular-nums text-muted">
        {hint}
      </p>
    </div>
  );
}

interface CatalogImportProps {
  onOpen: (provider: "TMDB" | "TICKETMASTER") => void;
}

export function CatalogImport({ onOpen }: CatalogImportProps) {
  return (
    <FormSection
      title="Preencher mais rápido"
      description="Busque um filme ou show e aproveite nome, sinopse e capa. Depois, revise os campos."
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" type="button" onClick={() => onOpen("TMDB")}>
          <Film className="size-4" aria-hidden="true" />
          Buscar filme no TMDb
        </Button>
        <Button variant="outline" type="button" onClick={() => onOpen("TICKETMASTER")}>
          <Music className="size-4" aria-hidden="true" />
          Buscar show na Ticketmaster
        </Button>
      </div>
    </FormSection>
  );
}

interface EventFormValues {
  title: string;
  category: string;
  description: string;
  bannerUrl: string;
  eventDate: string;
  endDate: string;
  entryStartTime: string;
  locationName: string;
  cityName: string;
  stateUf: string;
  street: string;
  number: string;
  neighborhood: string;
}

interface EventFormFieldsProps {
  values: EventFormValues;
  onChange: { [Field in keyof EventFormValues]: (value: string) => void };
  isAdult: boolean;
  onIsAdultChange: (value: boolean) => void;
  errors: Record<string, string>;
  minDate?: string;
}

export function EventFormFields({
  values,
  onChange,
  isAdult,
  onIsAdultChange,
  errors,
  minDate,
}: EventFormFieldsProps) {
  const field = (name: keyof EventFormValues) => ({
    value: values[name],
    error: errors[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      onChange[name](event.target.value),
  });

  return (
    <>
      <FormSection title="Sobre o evento">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Nome do evento" placeholder="Ex: Festival de Verão" {...field("title")} />
          <Select label="Categoria" {...field("category")}>
            {EVENT_CATEGORIES_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <WithHint
          id="description-hint"
          hint={`${values.description.length} de no mínimo ${MIN_DESCRIPTION_LENGTH} caracteres`}
        >
          <Textarea
            label="Descrição"
            placeholder="Conte o que o público vai encontrar"
            className="min-h-40"
            aria-describedby="description-hint"
            {...field("description")}
          />
        </WithHint>

        <div className="flex gap-3">
          <input
            type="checkbox"
            id="isAdult"
            checked={isAdult}
            onChange={(event) => onIsAdultChange(event.target.checked)}
            aria-describedby="is-adult-hint"
            className="mt-3 size-5 shrink-0 accent-ink"
          />
          <div>
            <label htmlFor="isAdult" className="flex min-h-11 cursor-pointer items-center font-bold">
              Evento para maiores de 18 anos
            </label>
            <p id="is-adult-hint" className="text-sm text-muted">
              A classificação +18 aparece na página do evento.
            </p>
          </div>
        </div>
      </FormSection>

      <FormSection title="Capa">
        <Input label="Endereço da imagem" placeholder="https://..." {...field("bannerUrl")} />
        {isAllowedImageUrl(values.bannerUrl) && (
          <div className="space-y-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-block bg-ink">
              <EventPhoto
                src={values.bannerUrl}
                title={values.title}
                sizes="(min-width: 1024px) 860px, 100vw"
                className="object-contain"
              />
            </div>
            <Button variant="outline" size="sm" type="button" onClick={() => onChange.bannerUrl("")}>
              Remover capa
            </Button>
          </div>
        )}
      </FormSection>

      <FormSection title="Data e horário" description="No horário de Brasília.">
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <WithHint id="event-date-hint" hint="Quando a apresentação começa">
            <Input
              label="Início"
              type="datetime-local"
              min={minDate}
              aria-describedby="event-date-hint"
              {...field("eventDate")}
            />
          </WithHint>
          <WithHint id="end-date-hint" hint="Previsão de encerramento">
            <Input
              label="Término (opcional)"
              type="datetime-local"
              min={values.eventDate || minDate}
              aria-describedby="end-date-hint"
              {...field("endDate")}
            />
          </WithHint>
          <WithHint id="entry-start-hint" hint="Entre 30 minutos e 6 horas antes do início">
            <Input
              label="Abertura dos portões"
              type="datetime-local"
              min={minDate}
              aria-describedby="entry-start-hint"
              {...field("entryStartTime")}
            />
          </WithHint>
        </div>
      </FormSection>

      <FormSection title="Local">
        <Input label="Nome do local" placeholder="Ex: Allianz Parque" {...field("locationName")} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Input
            label="Cidade"
            placeholder="Ex: São Paulo"
            {...field("cityName")}
            error={errors["cityName"] || errors["city"]}
          />
          <Select label="Estado" {...field("stateUf")} error={errors["stateUf"] || errors["city"]}>
            <option value="">Selecione o estado</option>
            {BRAZIL_STATES.map((state) => (
              <option key={state.uf} value={state.uf}>
                {state.uf} - {state.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)]">
          <Input label="Rua" placeholder="Ex: Av. Francisco Matarazzo" {...field("street")} />
          <Input label="Número" placeholder="Ex: 1705 ou S/N" {...field("number")} />
          <Input label="Bairro" placeholder="Ex: Água Branca" {...field("neighborhood")} />
        </div>
      </FormSection>
    </>
  );
}
