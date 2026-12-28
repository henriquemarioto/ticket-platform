import { GatekeeperEvent } from "./types";

interface GatekeeperMetricsProps {
  event: GatekeeperEvent;
}

export function GatekeeperMetrics({ event }: GatekeeperMetricsProps) {
  const { totalSold, totalCheckedIn } = event;
  const pendingTickets = Math.max(0, totalSold - totalCheckedIn);
  const occupancyRate = totalSold > 0 ? Math.round((totalCheckedIn / totalSold) * 100) : 0;
  const progress = Math.min(100, Math.max(0, occupancyRate));

  return (
    <section aria-label="Entradas" className="space-y-4 rounded-block bg-ink-raised p-5 tabular-nums sm:p-6">
      <p className="label-caps text-muted-ink">Já entraram</p>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="display text-6xl">{totalCheckedIn}</span>
        <span className="text-lg text-muted-ink">de {totalSold} ingressos</span>
      </p>
      <div
        className="h-3 overflow-hidden rounded-full bg-smoke"
        role="progressbar"
        aria-label="Público presente"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-lilac transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 text-base">
        <span>
          Faltam <strong>{pendingTickets}</strong>
        </span>
        <span>
          <strong>{occupancyRate}%</strong> presentes
        </span>
      </p>
    </section>
  );
}
