import { cn } from "@/lib/utils";

const PATH =
  "M71.4 4.8A43.4 43.4 0 0 0 108.6 4.8A50 50 0 1 1 108.6 95.2A43.4 43.4 0 0 0 71.4 95.2A50 50 0 1 1 71.4 4.8Z";

export function Bean({ outlined = false, className }: { outlined?: boolean; className?: string }) {
  return (
    <svg
      viewBox={outlined ? "-10 -10 200 120" : "0 0 180 100"}
      fill={outlined ? "none" : "currentColor"}
      stroke={outlined ? "currentColor" : undefined}
      strokeWidth={outlined ? 20 : undefined}
      aria-hidden="true"
      className={cn("pointer-events-none", className)}
    >
      <path d={PATH} />
    </svg>
  );
}
