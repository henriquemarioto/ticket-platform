import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createTemporaryGatekeeperSchema } from "@/lib/validations/gatekeeper-management";
import { listEventGatekeepers, assignEventGatekeeper } from "@/services/event.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem gerenciar portaria.");

    const { id: eventId } = await params;
    const gatekeepers = await listEventGatekeepers(session.id, eventId);

    return NextResponse.json({
      success: true,
      gatekeepers,
    });
  } catch (error) {
    return handleApiError(error, "ListEventGatekeepersRoute", "Erro interno no servidor ao listar portaria.");
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await enforceRateLimit(req, "createGatekeeper");
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem criar contas de portaria.");

    const { id: eventId } = await params;
    const body = await req.json();
    const validation = createTemporaryGatekeeperSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Dados inválidos.", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const gatekeeper = await assignEventGatekeeper(session.id, eventId, validation.data);

    return NextResponse.json(
      {
        success: true,
        gatekeeper,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "AssignEventGatekeeperRoute", "Erro interno no servidor ao criar conta de portaria.");
  }
}
