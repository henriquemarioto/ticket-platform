import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updateEventStatusSchema } from "@/lib/validations/events";
import { updateEventStatus } from "@/services/event.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await enforceRateLimit(request, "updateEvent");
    const session = await requireRole(
      "ORGANIZER",
      "Apenas organizadores podem alterar o status de eventos."
    );

    const { id: eventId } = await params;
    const body = await request.json();
    const result = updateEventStatusSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: result.error.format() },
        { status: 400 }
      );
    }

    const updatedEvent = await updateEventStatus(session.id, eventId, result.data.status);

    return NextResponse.json({
      success: true,
      event: updatedEvent,
    });
  } catch (error) {
    return handleApiError(error, "UpdateEventStatusRoute", "Erro interno ao atualizar status do evento");
  }
}
