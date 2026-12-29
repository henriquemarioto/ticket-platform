"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import Link from "next/link";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { registerSchema } from "@/lib/validations/auth";
import { processPendingPurchase } from "@/lib/utils/pending-purchase";
import { AuthShell } from "../_components/auth-shell";

export default function RegisterPage() {
  const router = useRouter();
  const { success, error: toastError, toast } = useToast();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "ORGANIZER">("CUSTOMER");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ 
    name?: string; 
    email?: string; 
    password?: string;
    confirmPassword?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    try {
      const data = registerSchema.parse({ name, email, password, confirmPassword, role });

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro ao fazer cadastro");
      }

      success("Cadastro realizado com sucesso!");
      await processPendingPurchase(result.data.user.role, result.data.redirectUrl, router, {
        warning: (msg) => toast("warning", msg),
        error: toastError,
        info: (msg) => toast("info", msg),
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        err.issues.forEach((e: z.ZodIssue) => {
          if (e.path[0]) fieldErrors[e.path[0] as string] = e.message;
        });
        setErrors(fieldErrors);
      } else {
        toastError((err as Error).message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell title="Criar conta" intro="Compre ingressos ou publique os seus eventos.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          type="text"
          label="Nome completo"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          disabled={isLoading}
        />
        <Input
          type="email"
          label="E-mail"
          autoComplete="email"
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          disabled={isLoading}
        />
        <Input
          type="password"
          label="Senha (mínimo de 6 caracteres)"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          disabled={isLoading}
        />
        <Input
          type="password"
          label="Confirmar senha"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
          disabled={isLoading}
        />
        <Select
          label="O que você quer fazer?"
          value={role}
          onChange={(e) => setRole(e.target.value as "CUSTOMER" | "ORGANIZER")}
          disabled={isLoading}
        >
          <option value="CUSTOMER">Comprar ingressos</option>
          <option value="ORGANIZER">Organizar eventos</option>
        </Select>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>
          Criar conta
        </Button>
        <p className="text-sm text-muted">
          Este site é uma demonstração: as contas criadas aqui são apagadas a cada 3 dias. Não use uma senha que você
          já usa em outro lugar.
        </p>
      </form>

      <p className="mt-6">
        Já tem conta?{" "}
        <Link href="/login" className="font-bold underline decoration-2 underline-offset-4">
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}
