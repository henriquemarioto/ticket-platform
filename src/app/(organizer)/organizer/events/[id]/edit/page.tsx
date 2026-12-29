import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EditEventForm, EditEventInitialData } from "@/components/modules/events/EditEventForm";
import { isDemoEvent } from "@/lib/demo/demo-lock";
import { formatToDatetimeLocal } from "@/lib/utils/date-formatters";

interface EditEventPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEventPage({ params }: EditEventPageProps) {
  const session = await getSession();

  if (session?.role !== "ORGANIZER") {
    redirect("/login");
  }

  const { id } = await params;
  if (!id || isDemoEvent(id)) {
    redirect("/organizer");
  }

  const event = await prisma.event.findUnique({
    where: { id },
  });

  if (!event || event.organizerId !== session.id) {
    redirect("/organizer");
  }

  if (event.status === "FINISHED" || event.status === "CANCELLED") {
    redirect("/organizer");
  }

  // Parse City and UF
  let cityName = event.city || "";
  let stateUf = "";

  if (event.city && event.city.includes(",")) {
    const parts = event.city.split(",").map((p) => p.trim());
    cityName = parts[0] || "";
    stateUf = parts[1] || "";
  }

  const initialData: EditEventInitialData = {
    title: event.title,
    category: event.category as "SHOW" | "MOVIE" | "THEATER" | "FESTIVAL",
    description: event.description,
    bannerUrl: event.bannerUrl || "",
    eventDate: formatToDatetimeLocal(event.eventDate),
    endDate: event.endDate ? formatToDatetimeLocal(event.endDate) : "",
    entryStartTime: formatToDatetimeLocal(event.entryStartTime),
    locationName: event.locationName,
    street: event.street || "",
    number: event.number || "",
    neighborhood: event.neighborhood || "",
    cityName,
    stateUf,
    isAdult: event.isAdult,
  };

  return <EditEventForm eventId={event.id} initialData={initialData} />;
}
