import { describe, expect, it } from "vitest";
import { buildDemoEvents } from "@/lib/demo/events-catalog";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { checkoutSchema } from "@/lib/validations/checkout";
import { createEventSchema, updateEventSchema } from "@/lib/validations/events";
import { createTemporaryGatekeeperSchema } from "@/lib/validations/gatekeeper-management";
import { hasInappropriateLanguage, INAPPROPRIATE_LANGUAGE_MESSAGE } from "@/lib/validations/language";
import { hoursFromNow } from "../integration/helpers";

describe("Linguagem imprópria (UC31, RN15)", () => {
  it.each([
    "Show da puta",
    "PORRA",
    "Que Cuzão!",
    "viados",
    "vai se foder",
    "foda-se",
    "puuuutaaa",
    "porrrra",
    "p0rr4",
    "put@",
    "$h!t",
    "c@r@lho!",
    "sh!t!",
    "p u t a",
    "Festa p.u.t.a hoje",
    "p-u-t-4",
    "f.d.p.",
    "Festa a p u t a",
    "É p o r r a",
    "p u t a e tal",
    "o p.u.t.a",
    "a p u u t t a a e",
    "p u t 4",
    "ｐｕｔａ",
    "pu\u200bta",
    "puta.123@email.com",
    "puta@email.com",
    "puta123@email.com",
    "p0rra123@email.com",
    "joao_puta@email.com",
    "filho da puta",
    "Chupa  meu, pau",
    "débil mental",
    "nigger",
    "motherfucker",
  ])("recusa %j", (text) => {
    expect(hasInappropriateLanguage(text)).toBe(true);
  });

  it.each([
    "computador",
    "disputa",
    "reputação",
    "deputado",
    "Pinto",
    "Kick-Ass",
    "Rola Moça",
    "pau-brasil",
    "Pica-Pau Amarelo",
    "O Veado Branco",
    "Cacete",
    "Saco de São Francisco",
    "Galinha Pintadinha",
    "Sexo e as Negas",
    "Caça-nazistas",
    "Os Monólogos da Vagina",
    "Marcha das Vadias",
    "Ponta Porã, MS",
    "Níger",
    "Nigéria",
    "Cuiabá, MT",
    "Curitiba, PR",
    "Maricá, RJ",
    "Caraí, MG",
    "Putinga, RS",
    "Rua 25 de Março, 455",
    "S/N",
    "Km 50, Lote 7-A",
    "Setor A B C D",
    "Setores A, B, C, D, E, F, G",
    "A B C D E F G H I J K L M N O P Q R S T U V W X Y Z",
    "Quadra C, U 3",
    "Quadra C, U 5",
    "Bloco BC7",
    "Sala KC7",
    "Bloco B, C, T",
    "A.C.D.C.",
    "Show 100% ao vivo!!!",
    "Rock!Pop",
    "Assunção",
    "João Porras",
    "Maria da Conceição Machado Cunha",
    "Festa de Réveillon 2027 no fds",
    "joao.cunha77@email.com",
    "",
    "123",
  ])("aceita %j", (text) => {
    expect(hasInappropriateLanguage(text)).toBe(false);
  });

  it("aceita todos os textos do catálogo de demonstração", () => {
    const texts = buildDemoEvents(new Date()).flatMap(({ sectors, ...event }) => [
      ...Object.values(event).filter((value) => typeof value === "string"),
      ...sectors.flatMap(({ name, rows = [] }) => [name, ...rows]),
    ]);
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter(hasInappropriateLanguage)).toEqual([]);
  });

  it("verifica textos longos em tempo linear", () => {
    const start = performance.now();
    for (const pattern of ["a", "1", "a1", "a!", "a ", "!", "@$"]) hasInappropriateLanguage(pattern.repeat(50_000));
    expect(performance.now() - start).toBeLessThan(5_000);
  });

  it("verifica depressa uma descrição de 5.000 caracteres só com letras soltas", () => {
    const description = "a b c d e ".repeat(500);
    const start = performance.now();
    expect(hasInappropriateLanguage(description)).toBe(false);
    expect(performance.now() - start).toBeLessThan(500);
  });

  const BAD = "Puta";
  const register = {
    name: "Maria Pinto",
    email: "maria@email.com",
    password: "puta123",
    confirmPassword: "puta123",
  };
  const update = {
    title: "Festival de Inverno",
    description: "Descrição do evento. ".repeat(20),
    category: "SHOW",
    bannerUrl: "",
    locationName: "Casa de Shows",
    street: "Rua Augusta",
    number: "10",
    neighborhood: "Centro",
    city: "São Paulo, SP",
    eventDate: hoursFromNow(48).toISOString(),
    entryStartTime: hoursFromNow(47).toISOString(),
  };
  const sector = { name: "Cadeiras", type: "NUMBERED_SEATS", price: 10, rows: ["A", "B"], seatsPerRow: 5 };
  const create = { ...update, sectors: [sector] };
  const gatekeeper = { name: "Portão A", email: "portao@email.com", password: "puta123", autoGenerate: false };
  const checkout = { reservationId: "1", action: "REJECT", reason: "Saldo insuficiente" };

  it("aceita os dados válidos e não verifica a senha", () => {
    expect(registerSchema.safeParse(register).success).toBe(true);
    expect(loginSchema.safeParse({ email: "puta@email.com", password: "puta" }).success).toBe(true);
    expect(createEventSchema.safeParse(create).success).toBe(true);
    expect(updateEventSchema.safeParse(update).success).toBe(true);
    expect(createTemporaryGatekeeperSchema.safeParse(gatekeeper).success).toBe(true);
    expect(checkoutSchema.safeParse(checkout).success).toBe(true);
  });

  const eventFields = {
    title: BAD,
    description: `${update.description} ${BAD}`,
    locationName: BAD,
    street: BAD,
    number: BAD,
    neighborhood: BAD,
    city: `${BAD}, SP`,
  };

  it.each([
    ["cadastro", registerSchema, { ...register, name: BAD }, "name"],
    ["cadastro", registerSchema, { ...register, email: "puta.1@email.com" }, "email"],
    ...Object.entries(eventFields).flatMap(([field, value]) => [
      ["criação", createEventSchema, { ...create, [field]: value }, field] as const,
      ["edição", updateEventSchema, { ...update, [field]: value }, field] as const,
    ]),
    ["setor", createEventSchema, { ...create, sectors: [sector, { ...sector, name: BAD }] }, "sectors.1.name"],
    ["fileira", createEventSchema, { ...create, sectors: [{ ...sector, rows: ["A", BAD] }] }, "sectors.0.rows.1"],
    ["portaria", createTemporaryGatekeeperSchema, { ...gatekeeper, name: BAD }, "name"],
    ["portaria", createTemporaryGatekeeperSchema, { ...gatekeeper, email: "puta@email.com" }, "email"],
    ["pagamento", checkoutSchema, { ...checkout, reason: BAD }, "reason"],
  ] as const)("%s: aponta o campo com o erro (%#)", (_form, schema, data, path) => {
    const issues = schema.safeParse(data).error?.issues ?? [];
    expect(issues.map((issue) => [issue.path.join("."), issue.message])).toEqual([
      [path, INAPPROPRIATE_LANGUAGE_MESSAGE],
    ]);
  });
});
