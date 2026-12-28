import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { validateTicketSchema } from "@/lib/validations/gate";
import { validateGateTicket } from "@/services/gate.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function POST(req: Request) {
  try {
    await enforceRateLimit(req, "gateValidation");
    const session = await requireRole("GATEKEEPER", "Apenas operadores de portaria podem validar ingressos.");

    const body = await req.json();
    const result = validateTicketSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Dados inválidos", details: result.error.flatten() }, { status: 400 });
    }

    const { eventId, qrPayload, ticketCode } = result.data;

    const validationResult = await validateGateTicket({
      gatekeeperId: session.id,
      eventId,
      qrPayload,
      ticketCode,
    });

    return NextResponse.json(validationResult);
  } catch (error) {
    return handleApiError(error, "GateValidateRoute", "Erro interno ao validar ingresso");
  }
}
