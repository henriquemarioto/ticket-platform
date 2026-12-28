import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listAuthorizedGatekeeperEvents } from "@/services/gate.service";
import { GatekeeperDashboard } from "@/components/modules/gatekeeper/GatekeeperDashboard";

export const metadata = {
  title: "Portaria",
  description: "Validação de ingressos na entrada do evento",
};

export default async function GatekeeperPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login?returnUrl=/gatekeeper");
  }

  if (session.role !== "GATEKEEPER") {
    redirect("/forbidden");
  }

  const initialEvents = await listAuthorizedGatekeeperEvents(session.id);

  return (
    <GatekeeperDashboard
      initialEvents={initialEvents}
      initialServerTime={new Date().toISOString()}
    />
  );
}
