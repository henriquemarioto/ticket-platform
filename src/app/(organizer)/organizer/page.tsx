import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import { listOrganizerEvents } from "@/services/event.service";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EventPhoto } from "@/components/ui/event-photo";
import { EventStatusActions } from "@/components/modules/events/EventStatusActions";
import { EventGatekeeperButton } from "@/components/modules/organizer/EventGatekeeperButton";
import { OccupancyBar } from "@/components/modules/organizer/occupancy-bar";
import { isDemoEvent } from "@/lib/demo/demo-lock";
import { formatShortDateRange } from "@/lib/utils/date-formatters";
import { getEventCategoryLabel } from "@/lib/constants/event-categories";
import { Plus } from "lucide-react";

export default async function OrganizerDashboardPage() {
  const session = await getSession();

  if (session?.role !== "ORGANIZER") {
    redirect("/login");
  }

  const events = await listOrganizerEvents(session.id);

  const getStatusBadgeVariant = (status: string): "success" | "warning" | "danger" | "neutral" => {
    switch (status) {
      case "PUBLISHED": return "success";
      case "CLOSED": return "warning";
      case "CANCELLED": return "danger";
      default: return "neutral";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "DRAFT": return "Rascunho";
      case "PUBLISHED": return "Publicado";
      case "CLOSED": return "Encerrado";
      case "FINISHED": return "Finalizado";
      case "CANCELLED": return "Cancelado";
      default: return status;
    }
  };

  return (
    <div className="page-shell py-10 md:py-16">
      <div className="mb-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <h1 className="display-page">Meus eventos</h1>
        <Link href="/organizer/events/create" className={buttonClasses()}>
          <Plus className="size-4" aria-hidden="true" />
          Criar evento
        </Link>
      </div>

      {events.length === 0 ? (
        <p className="border-t border-line py-10 text-muted">
          Você ainda não tem eventos. Crie o primeiro para começar a vender ingressos.
        </p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {events.map((event) => {
            const totalCapacity = event.sectors.reduce((acc, sector) => acc + sector.totalCapacity, 0);
            const { soldTickets } = event;
            const isDemo = isDemoEvent(event.id);
            const isFinal = event.status === "FINISHED" || event.status === "CANCELLED";

            return (
              <li
                key={event.id}
                className="grid gap-5 py-6 md:grid-cols-[minmax(0,1fr)_12rem] md:items-center md:gap-x-8 xl:grid-cols-[minmax(0,1fr)_12rem_25rem]"
              >
                <div className="flex min-w-0 gap-4">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-block sm:w-32">
                    <EventPhoto
                      src={event.bannerUrl}
                      title={event.title}
                      sizes="128px"
                      fallbackClassName="hidden!"
                    />
                  </div>
                  <div className="min-w-0">
                    <Badge variant={getStatusBadgeVariant(event.status)}>{getStatusLabel(event.status)}</Badge>
                    <h2 className="mt-2 break-words text-xl lg:text-2xl">{event.title}</h2>
                    <p className="mt-1 text-sm tabular-nums text-muted">
                      {formatShortDateRange(event.eventDate, event.endDate)}
                    </p>
                    <p className="text-sm text-muted">
                      {getEventCategoryLabel(event.category)}
                      {event.isAdult && " · +18"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm tabular-nums">
                    <strong>{soldTickets.toLocaleString("pt-BR")}</strong>{" "}
                    <span className="text-muted">de {totalCapacity.toLocaleString("pt-BR")} vendidos</span>
                  </p>
                  <OccupancyBar rate={totalCapacity > 0 ? (soldTickets / totalCapacity) * 100 : 0} />
                </div>

                <div className="flex flex-wrap items-center gap-2 md:col-span-2 xl:col-span-1 xl:justify-end">
                  {isDemo ? (
                    <span className="text-sm text-muted">Evento de demonstração</span>
                  ) : (
                    <EventStatusActions
                      eventId={event.id}
                      currentStatus={event.status}
                      activeTickets={event.activeTickets}
                    />
                  )}
                  <EventGatekeeperButton eventId={event.id} eventTitle={event.title} />
                  {!isDemo && !isFinal && (
                    <Link
                      href={`/organizer/events/${event.id}/edit`}
                      aria-label={`Editar ${event.title}`}
                      className={buttonClasses({ variant: "ghost", size: "sm" })}
                    >
                      Editar
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
