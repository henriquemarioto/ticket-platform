import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validations/auth";
import { getSafeReturnUrl } from "@/lib/utils/return-url";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/services/errors";
import { z } from "zod";

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "login");
    const body = await request.json();
    const data = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Credenciais inválidas" },
        { status: 401 }
      );
    }

    const isValidPassword = await verifyPassword(data.password, user.passwordHash);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: "Credenciais inválidas" },
        { status: 401 }
      );
    }

    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    let redirectUrl = getSafeReturnUrl(body.returnUrl) ?? "/";
    if (user.role === "ORGANIZER") {
      redirectUrl = "/organizer/analytics";
    } else if (user.role === "GATEKEEPER") {
      redirectUrl = "/gatekeeper";
    }

    return NextResponse.json({ data: { user: { id: user.id, email: user.email, role: user.role }, redirectUrl } }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Erro de validação", details: error.issues },
        { status: 400 }
      );
    }

    return handleApiError(error, "LoginRoute");
  }
}
