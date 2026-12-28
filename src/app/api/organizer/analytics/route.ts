import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getOrganizerAnalytics } from "@/services/event.service";
import { handleApiError } from "@/services/errors";

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole("ORGANIZER", "Apenas organizadores podem visualizar métricas.");

    const { searchParams } = req.nextUrl;
    const eventId = searchParams.get("eventId");

    const analytics = await getOrganizerAnalytics(session.id, eventId);

    return NextResponse.json(analytics);
  } catch (error) {
    return handleApiError(error, "OrganizerAnalyticsRoute", "Erro interno no servidor ao carregar analytics.");
  }
}
