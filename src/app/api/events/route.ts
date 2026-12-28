import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createEventSchema, eventFiltersSchema } from "@/lib/validations/events";
import { listPublicEvents, createEvent } from "@/services/event.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const params = Object.fromEntries([...searchParams].filter(([, value]) => value !== ""));
    const filters = eventFiltersSchema.safeParse({ ...params, q: params.q ?? params.query });

    if (!filters.success) {
      return NextResponse.json(
        { error: "Filtros inválidos.", details: filters.error.flatten() },
        { status: 400 }
      );
    }

    const events = await listPublicEvents(filters.data);

    return NextResponse.json({
      success: true,
      total: events.length,
      events,
    });
  } catch (error) {
    return handleApiError(error, "ListEventsRoute", "Erro interno no servidor ao listar eventos.");
  }
}

export async function POST(req: NextRequest) {
  try {
    await enforceRateLimit(req, "createEvent");
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem criar eventos.");

    const body = await req.json();
    const validation = createEventSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Dados de evento inválidos.", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const event = await createEvent(session.id, validation.data);

    return NextResponse.json(
      { success: true, event },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "CreateEventRoute", "Erro interno no servidor ao criar evento.");
  }
}
