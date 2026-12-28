import { cn } from "@/lib/utils";

/**
 * As pontas do "D" e do "gancho" seguem muito além do viewBox: quem recorta é a borda da seção
 * (use `overflow-clip` nela). Gire com `rotate-*` para obter o "U" (90°) e o arco (-90°).
 */
const PATHS = {
  d: ["M-3000 14H100A86 86 0 0 1 100 186H-3000", "M-3000 70H100A30 30 0 0 1 100 130H-3000"],
  hook: ["M3000 46H186C158 46 146 14 100 14A86 86 0 0 0 100 186C146 186 158 154 186 154H3000"],
};

const TONES = {
  lilac: "text-lilac",
  cobalt: "text-cobalt",
  smoke: "text-smoke",
};

interface GraphicShapeProps {
  shape: keyof typeof PATHS;
  tone: keyof typeof TONES;
  className?: string;
}

export function GraphicShape({ shape, tone, className }: GraphicShapeProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="28"
      aria-hidden="true"
      className={cn("pointer-events-none absolute overflow-visible", TONES[tone], className)}
    >
      {PATHS[shape].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
