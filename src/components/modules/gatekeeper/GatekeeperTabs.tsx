"use client";

import { useRef, useState } from "react";
import { Camera, Keyboard } from "lucide-react";
import { GatekeeperEvent, EventMetrics } from "./types";
import { GatekeeperScanner } from "./GatekeeperScanner";
import { GatekeeperManualInput } from "./GatekeeperManualInput";
import { GatekeeperResultCard, ValidationDetails } from "./GatekeeperResultCard";
import { ValidationResult, triggerGatekeeperFeedback } from "@/lib/gatekeeper-feedback";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export type ValidationMode = "camera" | "manual";

const MODES = [
  { mode: "camera", label: "Câmera", icon: Camera },
  { mode: "manual", label: "Digitar código", icon: Keyboard },
] as const;

interface GatekeeperTabsProps {
  event: GatekeeperEvent;
  activeMode: ValidationMode;
  onSelectMode: (mode: ValidationMode) => void;
  onValidationSuccess: () => void;
  onValidationComplete?: (metrics?: EventMetrics) => void;
}

export function GatekeeperTabs({
  event,
  activeMode,
  onSelectMode,
  onValidationSuccess,
  onValidationComplete,
}: GatekeeperTabsProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{ status: ValidationResult; details: ValidationDetails } | null>(null);
  const nextReadTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { error } = useToast();

  const readNext = () => {
    clearTimeout(nextReadTimer.current);
    setResult(null);
    setIsProcessing(false);
  };

  const handleValidate = async (payload: { qrPayload?: string; ticketCode?: string }) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setResult(null);

    try {
      const res = await fetch("/api/gate/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          ...payload,
        }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Erro na validação.");
      }

      const valResult = data.result as ValidationResult;
      
      triggerGatekeeperFeedback(valResult);
      
      setResult({
        status: valResult,
        details: {
          code: payload.ticketCode || data.ticket?.code,
          participantName: data.ticket?.customerName,
          sector: data.ticket?.sectorName,
          seat: data.ticket?.seat,
          usedAt: data.usedAt,
          correctEventName: data.expectedEvent,
          message: data.message,
        }
      });

      if (valResult === "VALID") {
        onValidationSuccess();
      }

      if (data.eventMetrics && onValidationComplete) {
        onValidationComplete(data.eventMetrics);
      }

      if (activeMode === "camera") {
        nextReadTimer.current = setTimeout(readNext, 2000);
      } else {
        setIsProcessing(false);
      }
      
    } catch (err) {
      error((err as Error).message);
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Como validar" className="grid grid-cols-2 gap-1 rounded-full bg-ink-raised p-1">
        {MODES.map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            onClick={() => {
              onSelectMode(mode);
              setResult(null);
            }}
            aria-pressed={activeMode === mode}
            className={cn(
              "flex min-h-14 items-center justify-center gap-2 rounded-full px-3 text-base font-bold leading-tight transition-colors duration-200",
              activeMode === mode ? "bg-paper text-ink" : "text-paper hover:bg-smoke"
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {activeMode === "camera" ? (
        <GatekeeperScanner
          onScan={(qrPayload) => handleValidate({ qrPayload })}
          onSwitchToManual={() => onSelectMode("manual")}
          isProcessing={isProcessing}
        />
      ) : (
        <GatekeeperManualInput
          onValidate={(ticketCode) => handleValidate({ ticketCode })}
          isProcessing={isProcessing}
          isResultOpen={result !== null}
        />
      )}

      {result && <GatekeeperResultCard result={result.status} details={result.details} onNext={readNext} />}
    </div>
  );
}
