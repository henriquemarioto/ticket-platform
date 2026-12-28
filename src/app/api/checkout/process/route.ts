import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validations/checkout";
import { processCheckout } from "@/services/checkout.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";

export async function POST(req: Request) {
  try {
    await enforceRateLimit(req, "checkout");
    const session = await requireRole("CUSTOMER", "Apenas clientes podem concluir compras.");

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const result = await processCheckout({
      ...parsed.data,
      customerId: session.id,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, "CheckoutProcessRoute", "Erro ao processar o checkout");
  }
}
