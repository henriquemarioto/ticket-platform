import { cn } from "@/lib/utils";

export interface LoadingScreenProps {
  className?: string;
  fullScreen?: boolean;
}

export function LoadingScreen({ className, fullScreen = true }: LoadingScreenProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex w-full flex-col items-center justify-center gap-5",
        fullScreen ? "min-h-[calc(100dvh-4rem)]" : "py-12",
        className
      )}
    >
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" className="size-16 animate-spin" aria-hidden="true">
        <path d="M32 6A26 26 0 1 1 6 32" strokeWidth="10" />
        <path d="M32 23A9 9 0 1 1 23 32" strokeWidth="8" className="text-lilac" />
      </svg>
      <span className="label-caps">Carregando</span>
    </div>
  );
}
