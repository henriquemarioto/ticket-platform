"use client";

import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface GatekeeperManualInputProps {
  onValidate: (code: string) => void;
  isProcessing: boolean;
  isResultOpen: boolean;
}

export function GatekeeperManualInput({ onValidate, isProcessing, isResultOpen }: GatekeeperManualInputProps) {
  const [code, setCode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isProcessing && !isResultOpen) inputRef.current?.focus();
  }, [isProcessing, isResultOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || isProcessing) return;
    onValidate(code.trim().toUpperCase());
    setCode("");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-block bg-ink-raised p-5 sm:p-6">
      <Input
        ref={inputRef}
        id="ticket-code"
        type="text"
        label="Código do ingresso"
        placeholder="TKT-4819"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))}
        className="min-h-16 px-4 font-mono text-2xl uppercase tracking-wider"
        disabled={isProcessing}
      />
      <Button
        type="submit"
        size="lg"
        disabled={!code.trim() || isProcessing}
        loading={isProcessing}
        className="min-h-16 w-full text-base"
      >
        Validar ingresso
      </Button>
    </form>
  );
}
