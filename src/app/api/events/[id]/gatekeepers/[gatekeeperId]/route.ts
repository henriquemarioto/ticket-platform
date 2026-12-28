import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { removeEventGatekeeper } from "@/services/event.service";
import { handleApiError } from "@/services/errors";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; gatekeeperId: string }> }
) {
  try {
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem remover portaria.");

    const { id: eventId, gatekeeperId } = await params;

    const result = await removeEventGatekeeper(session.id, eventId, gatekeeperId);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleApiError(error, "RemoveEventGatekeeperRoute", "Erro interno no servidor ao desvincular operador de portaria.");
  }
}
