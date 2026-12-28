"use client";

import React, { useState, useEffect, useSyncExternalStore, useMemo } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { AlertCircle, Download, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime, getBrasiliaDateKey } from "@/lib/utils/date-formatters";
import { Button, buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OccupancyBar } from "@/components/modules/organizer/occupancy-bar";

interface EventOption {
  id: string;
  title: string;
}

interface AnalyticsSummary {
  totalRevenue: number;
  totalTicketsSold: number;
  totalCapacity: number;
  occupancyRate: number;
  checkedInCount: number;
  checkInRate: number;
  averageTicketPrice: number;
}

interface SectorMetric {
  sectorName: string;
  capacity: number;
  sold: number;
  available: number;
  revenue: number;
  occupancyRate: number;
}

interface SalesTimelineItem {
  date: string;
  formattedDate: string;
  amount: number;
  tickets: number;
}

interface AttendanceItem {
  name: string;
  value: number;
}

interface AnalyticsResponse {
  events: EventOption[];
  summary: AnalyticsSummary;
  sectors: SectorMetric[];
  salesTimeline: SalesTimelineItem[];
  attendanceDistribution: AttendanceItem[];
}

const emptySubscribe = () => () => {};

const formatNumber = (value: number) => {
  return new Intl.NumberFormat("pt-BR").format(value);
};

const formatPercent = (value: number) => `${value.toFixed(1).replace(".", ",")}%`;

const AXIS_TICK = { fontSize: 12, fill: "var(--color-muted)" };

/** Segue a ordem de `attendanceDistribution`: presentes, aguardando entrada e vagas livres. */
const ATTENDANCE_FILLS = ["bg-ink", "bg-cobalt", "bg-line"];

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="text-2xl">{title}</h2>
      {description && <p className="mt-2 text-sm tabular-nums text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-block bg-paper-dim px-6 py-10 text-muted">{children}</p>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="border-t border-line py-4">
      <dt className="text-sm font-bold">{label}</dt>
      <dd className="mt-1 text-3xl font-bold leading-tight tabular-nums">{value}</dd>
      <dd className="mt-1 text-sm tabular-nums text-muted">{detail}</dd>
    </div>
  );
}

function ChartFrame({ children }: { children: React.ReactNode }) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isMounted) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="h-72 w-full tabular-nums">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function ChartTooltip({ title, rows }: { title: string; rows: [label: string, value: string][] }) {
  return (
    <div className="min-w-44 rounded-field border border-line bg-paper p-3 text-sm text-ink shadow-lg">
      <p className="font-bold">{title}</p>
      {rows.map(([label, value]) => (
        <p key={label} className="mt-1 flex justify-between gap-4 tabular-nums">
          <span className="text-muted">{label}</span>
          <span className="font-bold">{value}</span>
        </p>
      ))}
    </div>
  );
}

function SalesSection({ timeline, hasSales }: { timeline: SalesTimelineItem[]; hasSales: boolean }) {
  const amount = timeline.reduce((sum, day) => sum + day.amount, 0);
  const tickets = timeline.reduce((sum, day) => sum + day.tickets, 0);

  if (!hasSales && timeline.every((day) => day.amount === 0)) {
    return (
      <Section title="Últimos 7 dias">
        <EmptyNote>As vendas aparecem aqui a partir do primeiro ingresso vendido.</EmptyNote>
      </Section>
    );
  }

  return (
    <Section
      title="Últimos 7 dias"
      description={`${formatCurrency(amount)} em ${formatNumber(tickets)} ${tickets === 1 ? "ingresso" : "ingressos"}`}
    >
      <ChartFrame>
        <AreaChart data={timeline} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey="formattedDate"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: "var(--color-muted)" }}
          />
          <YAxis
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => (value >= 1000 ? `R$ ${formatNumber(value / 1000)} mil` : `R$ ${value}`)}
            width={76}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const day = payload[0].payload as SalesTimelineItem;
              return (
                <ChartTooltip
                  title={day.formattedDate}
                  rows={[
                    ["Receita", formatCurrency(day.amount)],
                    ["Ingressos", formatNumber(day.tickets)],
                  ]}
                />
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="var(--color-ink)"
            strokeWidth={2}
            fill="var(--color-lilac)"
            fillOpacity={1}
          />
        </AreaChart>
      </ChartFrame>
      <ul className="sr-only">
        {timeline.map((day) => (
          <li key={day.date}>
            {day.formattedDate}: {formatCurrency(day.amount)}, {formatNumber(day.tickets)} ingressos
          </li>
        ))}
      </ul>
    </Section>
  );
}

function AttendanceSection({ items, totalCapacity }: { items: AttendanceItem[]; totalCapacity: number }) {
  if (totalCapacity === 0) {
    return (
      <Section title="Público">
        <EmptyNote>Este evento ainda não tem setores cadastrados.</EmptyNote>
      </Section>
    );
  }

  const share = (value: number) => (value / totalCapacity) * 100;

  return (
    <Section title="Público" description={`Lotação de ${formatNumber(totalCapacity)} lugares`}>
      <div className="flex h-16 gap-0.5 overflow-hidden rounded-field" aria-hidden="true">
        {items.map((item, index) => (
          <div key={item.name} className={ATTENDANCE_FILLS[index]} style={{ width: `${share(item.value)}%` }} />
        ))}
      </div>
      <dl className="mt-4 divide-y divide-line">
        {items.map((item, index) => (
          <div key={item.name} className="flex items-center gap-3 py-3 tabular-nums">
            <span className={`size-4 shrink-0 rounded-sm ${ATTENDANCE_FILLS[index]}`} aria-hidden="true" />
            <dt className="flex-1">{item.name}</dt>
            <dd className="font-bold">{formatNumber(item.value)}</dd>
            <dd className="w-16 text-right text-muted">{formatPercent(share(item.value))}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function SectorsSection({ sectors }: { sectors: SectorMetric[] }) {
  if (sectors.length === 0) return <EmptyNote>Este evento ainda não tem setores cadastrados.</EmptyNote>;

  return (
    <div className="space-y-10">
      <ChartFrame>
        <BarChart data={sectors} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey="sectorName"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: "var(--color-muted)" }}
          />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatNumber} />
          <Tooltip
            cursor={{ fill: "var(--color-paper-dim)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const sector = payload[0].payload as SectorMetric;
              return (
                <ChartTooltip
                  title={sector.sectorName}
                  rows={[
                    ["Lotação", formatNumber(sector.capacity)],
                    ["Vendidos", `${formatNumber(sector.sold)} (${formatPercent(sector.occupancyRate)})`],
                    ["Disponíveis", formatNumber(sector.available)],
                    ["Receita", formatCurrency(sector.revenue)],
                  ]}
                />
              );
            }}
          />
          <Legend
            verticalAlign="top"
            align="left"
            height={36}
            formatter={(value) => <span className="text-sm text-ink">{value}</span>}
          />
          <Bar
            dataKey="capacity"
            name="Lotação"
            fill="var(--color-line)"
            radius={[4, 4, 0, 0]}
            maxBarSize={64}
          />
          <Bar
            dataKey="sold"
            name="Vendidos"
            fill="var(--color-cobalt)"
            radius={[4, 4, 0, 0]}
            maxBarSize={64}
          />
        </BarChart>
      </ChartFrame>

      <table className="hidden w-full text-left tabular-nums md:table">
        <thead className="border-b border-ink text-sm">
          <tr>
            <th scope="col" className="py-3 pr-4">Setor</th>
            <th scope="col" className="px-4 py-3 text-right">Lotação</th>
            <th scope="col" className="px-4 py-3 text-right">Vendidos</th>
            <th scope="col" className="px-4 py-3 text-right">Disponíveis</th>
            <th scope="col" className="px-4 py-3">Ocupação</th>
            <th scope="col" className="py-3 pl-4 text-right">Receita</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sectors.map((sector) => (
            <tr key={sector.sectorName}>
              <th scope="row" className="py-4 pr-4">{sector.sectorName}</th>
              <td className="px-4 py-4 text-right">{formatNumber(sector.capacity)}</td>
              <td className="px-4 py-4 text-right">{formatNumber(sector.sold)}</td>
              <td className="px-4 py-4 text-right">{formatNumber(sector.available)}</td>
              <td className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-24">
                    <OccupancyBar rate={sector.occupancyRate} />
                  </div>
                  {formatPercent(sector.occupancyRate)}
                </div>
              </td>
              <td className="py-4 pl-4 text-right font-bold">{formatCurrency(sector.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line border-y border-line tabular-nums md:hidden">
        {sectors.map((sector) => (
          <li key={sector.sectorName} className="space-y-2 py-4">
            <div className="flex items-baseline justify-between gap-4 font-bold">
              <span className="min-w-0 break-words">{sector.sectorName}</span>
              <span className="whitespace-nowrap">{formatCurrency(sector.revenue)}</span>
            </div>
            <OccupancyBar rate={sector.occupancyRate} />
            <p className="text-sm text-muted">
              {formatNumber(sector.sold)} de {formatNumber(sector.capacity)} vendidos (
              {formatPercent(sector.occupancyRate)}), {formatNumber(sector.available)} disponíveis
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-12" role="status">
      <span className="sr-only">Carregando números</span>
      <Skeleton className="h-11 w-full sm:w-80" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-12 lg:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

export function AnalyticsDashboard() {
  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    fetch(
      `/api/organizer/analytics?eventId=${encodeURIComponent(selectedEventId)}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(
            errData.error || "Não foi possível carregar os números."
          );
        }
        return res.json();
      })
      .then((json: AnalyticsResponse) => {
        if (!ignore) {
          setData(json);
          setError(null);
          setLoading(false);
          setRefreshing(false);
        }
      })
      .catch((err: unknown) => {
        if (
          !ignore &&
          !(err instanceof DOMException && err.name === "AbortError")
        ) {
          const message =
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os números.";
          setError(message);
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [selectedEventId, reloadKey]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    setReloadKey((prev) => prev + 1);
  };

  const handleSelectEvent = (eventId: string) => {
    setSelectedEventId(eventId);
    setLoading(true);
  };

  const sectors = data?.sectors;
  const sortedSectors = useMemo(() => {
    if (!sectors) return [];
    return [...sectors].sort((a, b) => b.revenue - a.revenue);
  }, [sectors]);

  const downloadCSV = () => {
    if (!data) return;

    const eventTitle =
      selectedEventId === "all"
        ? "Todos os Eventos"
        : data.events.find((e) => e.id === selectedEventId)?.title ||
          selectedEventId;

    const sectorSection =
      selectedEventId === "all"
        ? [
            `DETALHAMENTO POR SETOR`,
            `Disponível ao selecionar um evento específico`,
            ``,
          ]
        : [
            `DETALHAMENTO POR SETOR`,
            `Setor,Capacidade,Vendidos,Disponíveis,Taxa de Ocupação (%),Receita (R$)`,
            ...sortedSectors.map(
              (s) =>
                `"${s.sectorName}",${s.capacity},${s.sold},${s.available},"${s.occupancyRate}%","${formatCurrency(s.revenue)}"`
            ),
            ``,
          ];

    const lines: string[] = [
      `RELATÓRIO ANALÍTICO - TICKET PLATFORM`,
      `Evento: "${eventTitle}"`,
      `Data da Exportação: "${formatDateTime(new Date())}"`,
      ``,
      `RESUMO EXECUTIVO`,
      `Métrica,Valor`,
      `Receita Bruta Total,"${formatCurrency(data.summary.totalRevenue)}"`,
      `Total de Ingressos Vendidos,${data.summary.totalTicketsSold}`,
      `Capacidade Total,${data.summary.totalCapacity}`,
      `Taxa de Ocupação,"${data.summary.occupancyRate}%"`,
      `Presença na Portaria (Check-ins),${data.summary.checkedInCount}`,
      `Taxa de Comparecimento,"${data.summary.checkInRate}%"`,
      `Ticket Médio,"${formatCurrency(data.summary.averageTicketPrice)}"`,
      ``,
      ...sectorSection,
      `HISTÓRICO DE VENDAS (ÚLTIMOS 7 DIAS)`,
      `Data,Ingressos Vendidos,Receita (R$)`,
      ...data.salesTimeline.map(
        (t) => `"${t.date}",${t.tickets},"${formatCurrency(t.amount)}"`
      ),
    ];

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `analytics_${selectedEventId}_${getBrasiliaDateKey(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasEvents = !!data && data.events.length > 0;

  return (
    <>
      <div className="mb-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <h1 className="display-page">Resultados</h1>
        {hasEvents && (
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleManualRefresh} disabled={refreshing || loading}>
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              Atualizar
            </Button>
            <Button onClick={downloadCSV}>
              <Download className="size-4" aria-hidden="true" />
              Exportar CSV
            </Button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-8 flex items-center gap-2 font-medium text-danger">
          <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {!data ? (
        error ? (
          <Button onClick={handleManualRefresh} loading={refreshing}>
            Tentar de novo
          </Button>
        ) : (
          <LoadingState />
        )
      ) : !hasEvents ? (
        <div className="space-y-6 border-t border-line pt-10">
          <p className="text-muted">Você ainda não tem eventos. As vendas e o público aparecem aqui depois que você criar um.</p>
          <Link href="/organizer/events/create" className={buttonClasses()}>
            Criar evento
          </Link>
        </div>
      ) : (
        <div className="space-y-16">
          <div className="max-w-md">
            <Select
              label="Evento"
              value={selectedEventId}
              onChange={(e) => handleSelectEvent(e.target.value)}
              disabled={loading || refreshing}
            >
              <option value="all">Todos os meus eventos ({data.events.length})</option>
              {data.events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title}
                </option>
              ))}
            </Select>
          </div>

          <div
            aria-busy={loading || refreshing}
            className={`space-y-16 transition-opacity duration-200 ${loading ? "opacity-50" : ""}`}
          >
            <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                label="Receita bruta"
                value={formatCurrency(data.summary.totalRevenue)}
                detail={data.summary.totalRevenue > 0 ? "Total vendido" : "Nenhuma venda ainda"}
              />
              <Metric
                label="Ingressos vendidos"
                value={formatNumber(data.summary.totalTicketsSold)}
                detail={`de ${formatNumber(data.summary.totalCapacity)} (${formatPercent(data.summary.occupancyRate)} de ocupação)`}
              />
              <Metric
                label="Entradas na portaria"
                value={formatNumber(data.summary.checkedInCount)}
                detail={`${formatPercent(data.summary.checkInRate)} dos ingressos vendidos`}
              />
              <Metric
                label="Valor médio"
                value={formatCurrency(data.summary.averageTicketPrice)}
                detail="por ingresso vendido"
              />
            </dl>

            <div className="grid gap-x-12 gap-y-16 lg:grid-cols-2">
              <SalesSection timeline={data.salesTimeline} hasSales={data.summary.totalTicketsSold > 0} />
              <AttendanceSection items={data.attendanceDistribution} totalCapacity={data.summary.totalCapacity} />
            </div>

            <Section title="Setores">
              {selectedEventId === "all" ? (
                <EmptyNote>Escolha um evento no filtro acima para comparar os setores.</EmptyNote>
              ) : (
                <SectorsSection sectors={sortedSectors} />
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
