"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { isAllowedImageUrl } from "@/lib/constants/image-hosts";

interface EventPhotoProps {
  src: string | null;
  title: string;
  sizes: string;
  preload?: boolean;
  loading?: "eager" | "lazy";
  className?: string;
  fallbackClassName?: string;
}

/** Preenche o contêiner posicionado. Sem imagem, ou se ela falhar, mostra o nome sobre lilás. */
export function EventPhoto({ src, title, sizes, preload, loading, className, fallbackClassName }: EventPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className="absolute inset-0 flex items-end overflow-hidden bg-lilac p-4 text-ink" aria-hidden="true">
        <span className={cn("display display-section line-clamp-4 break-words", fallbackClassName)}>{title}</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      preload={preload}
      loading={loading}
      fetchPriority={preload ? "high" : undefined}
      unoptimized={!isAllowedImageUrl(src)}
      onError={() => setFailedSrc(src)}
      className={cn("object-cover", className)}
    />
  );
}
