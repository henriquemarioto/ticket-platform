import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AnalyticsDashboard } from "@/components/modules/organizer/analytics/analytics-dashboard";

export default async function AnalyticsPage() {
  const session = await getSession();

  if (session?.role !== "ORGANIZER") {
    redirect("/login");
  }

  return (
    <div className="page-shell py-10 md:py-16">
      <AnalyticsDashboard />
    </div>
  );
}
