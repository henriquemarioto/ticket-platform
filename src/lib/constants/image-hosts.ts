/** Domínios aceitos para capas de evento. O next/image só carrega imagens destes endereços. */
export const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com", "image.tmdb.org", "s1.ticketm.net"];

export function isAllowedImageUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname } = new URL(value);
  return protocol === "https:" && ALLOWED_IMAGE_HOSTS.includes(hostname);
}
