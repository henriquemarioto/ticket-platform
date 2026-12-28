"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Ban, Check, CircleAlert, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ValidationResult } from "@/lib/gatekeeper-feedback";
import { formatDateTime } from "@/lib/utils/date-formatters";
import { cn } from "@/lib/utils";

export interface ValidationDetails {
  code?: string;
  ticketId?: string;
  participantName?: string;
  sector?: string;
  seat?: string;
  usedAt?: string;
  correctEventName?: string;
  message?: string;
}

interface GatekeeperResultCardProps {
  result: ValidationResult;
  details: ValidationDetails;
  onNext: () => void;
}

const STATUS = {
  VALID: { title: "Válido", icon: Check, surface: "bg-success text-paper" },
  ALREADY_USED: {
    title: "Já utilizado",
    icon: CircleAlert,
    surface: "bg-warning text-ink [--focus-color:var(--color-ink)]",
  },
  WRONG_EVENT: { title: "Evento errado", icon: Shuffle, surface: "bg-danger text-paper" },
  INVALID_CODE: { title: "Inválido", icon: Ban, surface: "bg-danger text-paper" },
};

function getExplanation(result: ValidationResult, details: ValidationDetails) {
  if (result === "VALID") return details.participantName;
  if (result === "ALREADY_USED") {
    return details.usedAt
      ? `Entrada registrada em ${formatDateTime(details.usedAt)}`
      : "Este ingresso já foi usado na entrada";
  }
  if (result === "WRONG_EVENT") {
    return details.correctEventName
      ? `Este ingresso é para ${details.correctEventName}`
      : "Este ingresso é para outro evento";
  }
  return details.message || "Código não reconhecido";
}

export function GatekeeperResultCard({ result, details, onNext }: GatekeeperResultCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const detailsId = useId();
  const { title, icon: Icon, surface } = STATUS[result];
  const explanation = getExplanation(result, details);

  // Fecha antes de sair do DOM para o navegador devolver o foco à origem.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={detailsId}
      onCancel={onNext}
      data-surface={result === "ALREADY_USED" ? undefined : "ink"}
      className={cn("fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden", surface)}
    >
      <div className="page-shell flex h-full flex-col">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain py-6 short:py-3">
          <div className="my-auto space-y-6 short:space-y-3">
            <div className="space-y-6 short:flex short:items-center short:gap-3 short:space-y-0">
              <Icon className="size-20 shrink-0 sm:size-28 short:size-10" strokeWidth={3} aria-hidden="true" />
              <h2
                id={titleId}
                className="display text-[clamp(3rem,min(15vw,22dvh),11rem)] short:text-[clamp(2.5rem,min(12vw,16dvh),5rem)]"
              >
                {title}
              </h2>
            </div>
            <div id={detailsId} className="space-y-4 short:space-y-2">
              {explanation && (
                <p className="max-w-[40ch] text-2xl font-bold leading-tight break-words sm:text-3xl">
                  {explanation}
                </p>
              )}
              {result === "VALID" && (details.sector || details.seat) && (
                <p className="flex flex-wrap gap-x-8 gap-y-2 text-2xl leading-tight sm:text-3xl">
                  {details.sector && (
                    <span>
                      Setor <strong>{details.sector}</strong>
                    </span>
                  )}
                  {details.seat && (
                    <span>
                      Assento <strong>{details.seat}</strong>
                    </span>
                  )}
                </p>
              )}
              {details.code && <p className="font-mono text-lg break-all">{details.code}</p>}
            </div>
          </div>
        </div>
        <div className="shrink-0 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 short:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button variant="secondary" size="lg" onClick={onNext} className="min-h-18 w-full text-lg short:min-h-12">
            Ler próximo
          </Button>
        </div>
      </div>
    </dialog>,
    document.body
  );
}
