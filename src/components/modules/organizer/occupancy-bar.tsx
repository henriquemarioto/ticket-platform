export function OccupancyBar({ rate }: { rate: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
      <div className="h-full bg-ink" style={{ width: `${Math.min(100, rate)}%` }} />
    </div>
  );
}
