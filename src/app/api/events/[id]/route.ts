import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updateEventSchema } from "@/lib/validations/events";
import { getPublicEvent, updateEvent } from "@/services/event.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "ID do evento não fornecido." }, { status: 400 });
    }

    const event = await getPublicEvent(id);

    return NextResponse.json({
      success: true,
      event,
    });
  } catch (error) {
    return handleApiError(error, "GetEventRoute", "Erro interno no servidor ao buscar evento.");
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await enforceRateLimit(req, "updateEvent");
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem editar eventos.");

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "ID do evento não fornecido." }, { status: 400 });
    }

    const body = await req.json();
    const validation = updateEventSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Dados de evento inválidos.",
          details: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const updatedEvent = await updateEvent(session.id, id, validation.data);

    return NextResponse.json({
      success: true,
      event: updatedEvent,
    });
  } catch (error) {
    return handleApiError(error, "UpdateEventRoute", "Erro interno no servidor ao atualizar evento.");
  }
}
