import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { logger } from "@/lib/logger";

export class ServiceError extends Error {
  public statusCode: number;
  public code?: string;
  public details?: unknown;

  constructor(message: string, statusCode: number = 400, code?: string, details?: unknown) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/** O PostgreSQL recusa o caractere nulo em textos com o código 22021. */
function isInvalidTextError(error: unknown) {
  return error instanceof Prisma.PrismaClientUnknownRequestError && error.message.includes("22021");
}

/** A conta ou o evento da requisição foi apagado pela renovação da demonstração (UC31, RN11). */
function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

function getRetryAfterHeader({ statusCode, details }: ServiceError): HeadersInit | undefined {
  if (statusCode !== 429) return undefined;
  const { retryAfterSeconds } = details as { retryAfterSeconds: number };
  return { "Retry-After": String(retryAfterSeconds) };
}

export function handleApiError(
  error: unknown,
  context: string,
  fallbackMessage: string = "Erro interno no servidor"
) {
  if (error instanceof ServiceError) {
    logger.warn(`[${context}] ServiceError: ${error.message}`, {
      statusCode: error.statusCode,
      code: error.code,
      details: error.details,
    });
    const extraFields =
      error.details && typeof error.details === "object" && !Array.isArray(error.details)
        ? error.details
        : error.details ? { details: error.details } : {};

    return NextResponse.json(
      {
        error: error.message,
        ...(error.code ? { code: error.code } : {}),
        ...extraFields,
      },
      { status: error.statusCode, headers: getRetryAfterHeader(error) }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Corpo da requisição não é um JSON válido." }, { status: 400 });
  }

  if (isInvalidTextError(error)) {
    return NextResponse.json({ error: "Texto com caracteres inválidos." }, { status: 400 });
  }

  if (isForeignKeyError(error)) {
    return NextResponse.json(
      {
        error: "Os dados da demonstração foram renovados. Entre de novo para continuar.",
        code: "DEMO_DATA_RESET",
      },
      { status: 409 }
    );
  }

  logger.error(`[${context}] Falha inesperada: ${fallbackMessage}`, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
