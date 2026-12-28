const INTERNAL_ORIGIN = "http://internal.invalid";

/** Devolve a URL apenas quando ela aponta para um caminho da própria aplicação (UC03 RN04). */
export function getSafeReturnUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;

  try {
    const url = new URL(value, INTERNAL_ORIGIN);
    if (url.origin !== INTERNAL_ORIGIN || url.pathname.startsWith("//")) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
