import { z } from "zod";
import { ALLOWED_IMAGE_HOSTS, isAllowedImageUrl } from "@/lib/constants/image-hosts";
import { appropriateLanguage } from "./language";

export const MIN_DESCRIPTION_LENGTH = 300;
const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 5_000;
const MAX_SECTORS = 10;
const MAX_GENERAL_CAPACITY = 100_000;
const MAX_ROWS = 50;
const MAX_SEATS_PER_ROW = 50;

const categorySchema = z.enum(["SHOW", "MOVIE", "THEATER", "FESTIVAL"]);

/** Uma capa antiga de outro domínio continua aceita enquanto não for trocada. */
export function getBannerUrlError(value: string, currentValue?: string) {
  if (value === "" || value === currentValue?.trim() || isAllowedImageUrl(value)) return undefined;
  return `Use um endereço https de um destes domínios: ${ALLOWED_IMAGE_HOSTS.join(", ")}`;
}

const newBannerUrlSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const message = getBannerUrlError(value);
    if (message) ctx.addIssue({ code: "custom", message });
  });

const titleSchema = z
  .string()
  .min(3, "Título do evento é obrigatório")
  .max(MAX_TITLE_LENGTH, `O título deve ter no máximo ${MAX_TITLE_LENGTH} caracteres`)
  .check(appropriateLanguage);

const descriptionSchema = z
  .string()
  .min(MIN_DESCRIPTION_LENGTH, "A descrição do evento deve conter no mínimo 300 caracteres")
  .max(
    MAX_DESCRIPTION_LENGTH,
    `A descrição deve ter no máximo ${MAX_DESCRIPTION_LENGTH.toLocaleString("pt-BR")} caracteres`
  )
  .check(appropriateLanguage);

const addressFields = {
  locationName: z.string().min(2, "Nome do local é obrigatório").check(appropriateLanguage),
  street: z.string().min(2, "Rua/Logradouro é obrigatório").check(appropriateLanguage),
  number: z.string().min(1, "Número é obrigatório").check(appropriateLanguage),
  neighborhood: z.string().min(2, "Bairro é obrigatório").check(appropriateLanguage),
  city: z
    .string()
    .min(4, "Cidade e UF são obrigatórios")
    .regex(/^.+,\s*[A-Z]{2}$/, "Campo obrigatório")
    .check(appropriateLanguage),
};

const externalIdSchema = z.string().trim().min(1).max(100).optional();

export const createSectorSchema = z.object({
  name: z.string().min(2, "Nome do setor é obrigatório").check(appropriateLanguage),
  type: z.enum(["GENERAL_ADMISSION", "NUMBERED_SEATS"]),
  price: z.coerce.number().positive("O valor deve ser maior que zero"),
  totalCapacity: z.coerce
    .number()
    .int()
    .max(MAX_GENERAL_CAPACITY, `Um setor de pista tem no máximo ${MAX_GENERAL_CAPACITY.toLocaleString("pt-BR")} vagas`)
    .optional(),
  rows: z
    .array(
      z.string().trim().toUpperCase().min(1, "Toda fileira precisa de um nome").check(appropriateLanguage)
    )
    .max(MAX_ROWS, `Um setor numerado tem no máximo ${MAX_ROWS} fileiras`)
    .optional(),
  seatsPerRow: z.coerce
    .number()
    .int()
    .max(MAX_SEATS_PER_ROW, `Cada fileira tem no máximo ${MAX_SEATS_PER_ROW} lugares`)
    .optional(),
}).refine(data => {
  if (data.type === "GENERAL_ADMISSION") {
    return data.totalCapacity !== undefined && data.totalCapacity > 0;
  }
  return true;
}, {
  message: "Capacidade é obrigatória para setores de pista",
  path: ["totalCapacity"]
}).refine(data => {
  if (data.type === "NUMBERED_SEATS") {
    return data.rows !== undefined && data.rows.length > 0 && data.seatsPerRow !== undefined && data.seatsPerRow > 0;
  }
  return true;
}, {
  message: "Fileiras e cadeiras por fileira são obrigatórias para assentos numerados",
  path: ["type"] // Generic path, can be handled in UI
}).refine(data => {
  return !data.rows || new Set(data.rows).size === data.rows.length;
}, {
  message: "As fileiras não podem se repetir",
  path: ["rows"]
});

export const createEventSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  category: categorySchema,
  bannerUrl: newBannerUrlSchema,
  externalId: externalIdSchema,
  ...addressFields,
  eventDate: z.string().datetime("Data e hora válidas são obrigatórias"),
  endDate: z.string().datetime("Data e hora de término válidas").optional().nullable().or(z.literal("")),
  entryStartTime: z.string().datetime("Data e hora de abertura dos portões válidas são obrigatórias"),
  isAdult: z.boolean().optional().default(false),
  sectors: z
    .array(createSectorSchema)
    .min(1, "Adicione ao menos um setor")
    .max(MAX_SECTORS, `Um evento tem no máximo ${MAX_SECTORS} setores`),
}).refine((data) => {
  return new Date(data.eventDate).getTime() > Date.now();
}, {
  message: "A data e hora do evento deve ser futura",
  path: ["eventDate"],
}).refine((data) => {
  return new Date(data.entryStartTime).getTime() > Date.now();
}, {
  message: "O horário de abertura dos portões deve ser futuro",
  path: ["entryStartTime"],
}).refine((data) => {
  const diffMs = new Date(data.eventDate).getTime() - new Date(data.entryStartTime).getTime();
  return diffMs >= 30 * 60 * 1000;
}, {
  message: "A abertura dos portões deve ser no mínimo 30 minutos antes do início do evento",
  path: ["entryStartTime"],
}).refine((data) => {
  const diffMs = new Date(data.eventDate).getTime() - new Date(data.entryStartTime).getTime();
  return diffMs <= 6 * 60 * 60 * 1000;
}, {
  message: "A abertura dos portões não pode ser anterior a 6 horas antes do início do evento",
  path: ["entryStartTime"],
}).refine((data) => {
  if (data.endDate && data.endDate.trim() !== "") {
    return new Date(data.endDate).getTime() > new Date(data.eventDate).getTime();
  }
  return true;
}, {
  message: "A data e hora de término deve ser posterior à data de início",
  path: ["endDate"],
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type CreateSectorInput = z.infer<typeof createSectorSchema>;

export const updateEventStatusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "FINISHED", "CANCELLED"]),
});

export type UpdateEventStatusInput = z.infer<typeof updateEventStatusSchema>;

export const updateEventSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  category: categorySchema,
  bannerUrl: z.string().trim(),
  externalId: externalIdSchema,
  ...addressFields,
  eventDate: z.string().datetime("Data e hora válidas são obrigatórias"),
  endDate: z.string().datetime("Data e hora de término válidas").optional().nullable().or(z.literal("")),
  entryStartTime: z.string().datetime("Data e hora de abertura dos portões válidas são obrigatórias"),
  isAdult: z.boolean().optional().default(false),
}).refine((data) => {
  const diffMs = new Date(data.eventDate).getTime() - new Date(data.entryStartTime).getTime();
  return diffMs >= 30 * 60 * 1000;
}, {
  message: "A abertura dos portões deve ser no mínimo 30 minutos antes do início do evento",
  path: ["entryStartTime"],
}).refine((data) => {
  const diffMs = new Date(data.eventDate).getTime() - new Date(data.entryStartTime).getTime();
  return diffMs <= 6 * 60 * 60 * 1000;
}, {
  message: "A abertura dos portões não pode ser anterior a 6 horas antes do início do evento",
  path: ["entryStartTime"],
}).refine((data) => {
  if (data.endDate && data.endDate.trim() !== "") {
    return new Date(data.endDate).getTime() > new Date(data.eventDate).getTime();
  }
  return true;
}, {
  message: "A data e hora de término deve ser posterior à data de início",
  path: ["endDate"],
});

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

const searchTextSchema = z
  .string()
  .trim()
  .refine((value) => !value.includes("\0"), "Texto com caracteres inválidos");

const filterDateSchema = z.iso
  .date("Use a data no formato AAAA-MM-DD")
  .refine((value) => value >= "2000-01-01" && value <= "2100-12-31", "Use uma data entre 2000 e 2100");

export const eventFiltersSchema = z
  .object({
    q: searchTextSchema.optional(),
    category: categorySchema.optional(),
    categories: z
      .string()
      .transform((value) => value.split(","))
      .pipe(z.array(categorySchema))
      .optional(),
    city: searchTextSchema.optional(),
    minPrice: z.coerce.number().min(0, "O preço mínimo não pode ser negativo").optional(),
    maxPrice: z.coerce.number().min(0, "O preço máximo não pode ser negativo").optional(),
    startDate: filterDateSchema.optional(),
    endDate: filterDateSchema.optional(),
    sort: z.enum(["date_asc", "price_asc", "price_desc", "title_asc"]).default("date_asc"),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { message: "O preço mínimo não pode ser maior que o máximo", path: ["minPrice"] }
  );

export type EventFilters = z.infer<typeof eventFiltersSchema>;
