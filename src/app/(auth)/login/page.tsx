"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { loginSchema } from "@/lib/validations/auth";
import { processPendingPurchase } from "@/lib/utils/pending-purchase";
import { AuthShell } from "../_components/auth-shell";

const TEST_PASSWORD = "Senha123!";

const TEST_ACCOUNTS = [
  { label: "Organizador", email: "organizador@ticketplatform.test" },
  { label: "Cliente Lucas", email: "cliente1@ticketplatform.test" },
  { label: "Cliente Camila", email: "cliente2@ticketplatform.test" },
  { label: "Portaria", email: "portaria@ticketplatform.test" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success, error: toastError, toast } = useToast();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    try {
      const data = loginSchema.parse({ email, password });
      const returnUrl = searchParams.get("returnUrl") || undefined;

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, returnUrl }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro ao fazer login");
      }

      success("Login realizado com sucesso!");
      await processPendingPurchase(result.data.user.role, result.data.redirectUrl, router, {
        warning: (msg) => toast("warning", msg),
        error: toastError,
        info: (msg) => toast("info", msg),
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: { email?: string; password?: string } = {};
        err.issues.forEach((e: z.ZodIssue) => {
          if (e.path[0]) fieldErrors[e.path[0] as "email" | "password"] = e.message;
        });
        setErrors(fieldErrors);
      } else {
        toastError((err as Error).message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrefill = (accountEmail: string) => {
    setErrors({});
    setEmail(accountEmail);
    setPassword(TEST_PASSWORD);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5">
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
          label="Senha"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          disabled={isLoading}
        />
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>
          Entrar
        </Button>
      </form>

      <p className="mt-6">
        Ainda não tem conta?{" "}
        <Link href="/register" className="font-bold underline decoration-2 underline-offset-4">
          Criar conta
        </Link>
      </p>

      <section aria-labelledby="contas-de-teste" className="mt-8 border-t border-line pt-6">
        <h2 id="contas-de-teste" className="font-sans text-base font-bold normal-case">
          Contas de teste
        </h2>
        <p className="text-sm text-muted">Escolha uma para preencher e-mail e senha.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {TEST_ACCOUNTS.map(({ label, email: accountEmail }) => (
            <Button
              key={accountEmail}
              type="button"
              variant="outline"
              size="sm"
              className="px-2"
              onClick={() => handlePrefill(accountEmail)}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthShell title="Entrar" intro="Acesse seus ingressos e continue sua compra.">
      <Suspense fallback={<p className="min-h-96 text-muted">Carregando...</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
