import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

const SIZES = {
  sm: "text-xl",
  md: "text-3xl",
  lg: "text-4xl sm:text-5xl",
};

export function BrandLogo({ size = "md", showTagline = false, className }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex flex-col gap-2", className)}>
      <span className={cn("display flex flex-col", SIZES[size])} style={{ lineHeight: 0.84 }}>
        <span>Ticket </span>
        <span>Platform</span>
      </span>
      {showTagline && <span className="text-sm">Ingressos para shows, teatro, cinema e festivais.</span>}
    </span>
  );
}
