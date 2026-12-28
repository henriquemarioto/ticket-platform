import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { listAuthorizedGatekeeperEvents } from "@/services/gate.service";
import { handleApiError } from "@/services/errors";

export async function GET() {
  try {
    const session = await requireRole(
      "GATEKEEPER",
      "Apenas operadores de portaria podem acessar esta rota."
    );

    const events = await listAuthorizedGatekeeperEvents(session.id);

    return NextResponse.json(
      {
        success: true,
        serverTime: new Date().toISOString(),
        events,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "GateEventsRoute", "Erro interno ao carregar eventos da portaria");
  }
}
