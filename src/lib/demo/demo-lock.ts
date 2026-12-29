export const DEMO_GATEKEEPER_EMAIL = "portaria@ticketplatform.test";

export function isDemoEvent(id: string) {
  return id.startsWith("demo-");
}
