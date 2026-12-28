import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET = process.env.AUTH_SECRET;
const IDENTITY_HEADERS = ["x-user-id", "x-user-email", "x-user-role"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  IDENTITY_HEADERS.forEach((name) => requestHeaders.delete(name));
  const upstream = { request: { headers: requestHeaders } };

  const publicRoutes = ["/", "/events", "/login", "/register", "/forbidden", "/api/events"];
  
  // Rotas que não exigem auth específica mas podem ter
  const isPublicRoute = 
    publicRoutes.includes(pathname) || 
    pathname.startsWith("/api/auth/") || 
    pathname.startsWith("/api/cron/") || 
    pathname.startsWith("/api/events/") || 
    pathname.startsWith("/events/") || 
    pathname.startsWith("/tickets/share/");

  const sessionToken = request.cookies.get("session")?.value;

  let payload = null;

  if (sessionToken && SECRET) {
    try {
      const secret = new TextEncoder().encode(SECRET);
      const verified = await jwtVerify(sessionToken, secret);
      payload = verified.payload as { id: string; email: string; role: string };
    } catch {
      // Token inválido
      payload = null;
    }
  }

  // Se a rota for protegida e o usuário não estiver logado
  if (!payload && !isPublicRoute) {
    // Se for uma requisição para a API, retorna 401 ao invés de redirecionar
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    // Redireciona para o login salvando a URL de retorno
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      const fullPath = `${pathname}${request.nextUrl.search}`;
      loginUrl.searchParams.set("returnUrl", fullPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Proteção de rotas baseada no Role (RBAC)
  if (payload) {
    const { role } = payload;

    if (pathname === "/login" || pathname === "/register") {
      if (role === "ORGANIZER") {
        return NextResponse.redirect(new URL("/organizer/analytics", request.url));
      }
      if (role === "GATEKEEPER") {
        return NextResponse.redirect(new URL("/gatekeeper", request.url));
      }
      if (role === "CUSTOMER") {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }

    if (role === "ORGANIZER" && pathname.startsWith("/checkout")) {
      return NextResponse.redirect(new URL("/organizer/analytics", request.url));
    }

    if (role === "GATEKEEPER") {
      if (
        pathname === "/" ||
        pathname === "/events" ||
        pathname.startsWith("/events/") ||
        pathname.startsWith("/checkout") ||
        pathname.startsWith("/my-tickets")
      ) {
        return NextResponse.redirect(new URL("/gatekeeper", request.url));
      }
    }

    const isForbidden =
      (pathname.startsWith("/organizer") && role !== "ORGANIZER") ||
      (pathname.startsWith("/gatekeeper") && role !== "GATEKEEPER");

    if (isForbidden) {
      return NextResponse.rewrite(new URL("/forbidden", request.url), { ...upstream, status: 403 });
    }
  }

  return NextResponse.next(upstream);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.svg, apple-icon.png, sitemap.xml, robots.txt (metadata files)
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|sitemap.xml|robots.txt).*)",
  ],
};
