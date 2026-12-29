"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { createTemporaryGatekeeperSchema } from "@/lib/validations/gatekeeper-management";
import { Check, Copy, RefreshCw } from "lucide-react";

interface GatekeeperItem {
  id: string;
  name: string;
  email: string;
  assignedAt: string;
}

interface EventGatekeepersModalProps {
  onClose: () => void;
  eventId: string;
  eventTitle: string;
}

export function EventGatekeepersModal({
  onClose,
  eventId,
  eventTitle,
}: EventGatekeepersModalProps) {
  const { success, error: toastError } = useToast();

  const [gatekeepers, setGatekeepers] = React.useState<GatekeeperItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isCreating, setIsCreating] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  // Form State
  const [name, setName] = React.useState("");
  const [autoGenerate, setAutoGenerate] = React.useState(true);
  const [customEmail, setCustomEmail] = React.useState("");
  const [customPassword, setCustomPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{ name?: string[]; email?: string[] }>({});

  // Last Generated Credentials Card
  const [createdAccount, setCreatedAccount] = React.useState<{
    name: string;
    email: string;
    password?: string;
  } | null>(null);
  const [hasCopied, setHasCopied] = React.useState(false);

  const fetchGatekeepers = React.useCallback(
    () =>
      fetch(`/api/events/${eventId}/gatekeepers`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          setGatekeepers(data.gatekeepers);
        })
        .catch((err: Error) => toastError(err.message || "Erro ao carregar lista de portaria."))
        .finally(() => setIsLoading(false)),
    [eventId, toastError]
  );

  React.useEffect(() => {
    fetchGatekeepers();
  }, [fetchGatekeepers]);

  const handleCreateGatekeeper = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (!name.trim() || name.trim().length < 2) {
      toastError("Nome ou identificação da portaria é obrigatório (mínimo 2 caracteres).");
      return;
    }

    if (!autoGenerate) {
      if (!customEmail.trim() || !customEmail.includes("@")) {
        toastError("Insira um e-mail válido.");
        return;
      }
      if (!customPassword || customPassword.length < 6) {
        toastError("A senha personalizada deve ter no mínimo 6 caracteres.");
        return;
      }
    }

    const payload = {
      name: name.trim(),
      autoGenerate,
      email: autoGenerate ? undefined : customEmail.trim(),
      password: autoGenerate ? undefined : customPassword,
    };
    const validation = createTemporaryGatekeeperSchema.safeParse(payload);
    if (!validation.success) {
      setErrors(validation.error.flatten().fieldErrors);
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch(`/api/events/${eventId}/gatekeepers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        success("Conta de portaria vinculada com sucesso!");
        setCreatedAccount({
          name: data.gatekeeper.name,
          email: data.gatekeeper.email,
          password: data.gatekeeper.generatedPassword || customPassword,
        });
        setHasCopied(false);
        setName("");
        setCustomEmail("");
        setCustomPassword("");
        fetchGatekeepers();
      } else {
        toastError(data.error || "Falha ao gerar conta de portaria.");
      }
    } catch {
      toastError("Erro de conexão ao criar conta de portaria.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteGatekeeper = async (gatekeeperId: string) => {
    setDeletingId(gatekeeperId);
    try {
      const res = await fetch(`/api/events/${eventId}/gatekeepers/${gatekeeperId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok && data.success) {
        success("Operador desvinculado do evento com sucesso.");
        setGatekeepers((prev) => prev.filter((g) => g.id !== gatekeeperId));
      } else {
        toastError(data.error || "Erro ao desvincular operador.");
      }
    } catch {
      toastError("Erro de conexão ao desvincular operador.");
    } finally {
      setDeletingId(null);
    }
  };

  const copyCredentials = async () => {
    if (!createdAccount) return;
    const textToCopy = `🎫 Credenciais de Acesso à Portaria
Evento: ${eventTitle}
E-mail: ${createdAccount.email}
Senha: ${createdAccount.password}
Acesse: ${window.location.origin}/login`;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setHasCopied(true);
      success("Credenciais copiadas para a área de transferência!");
      setTimeout(() => setHasCopied(false), 3000);
    } catch {
      toastError("Não foi possível copiar automaticamente.");
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Equipe da portaria" className="max-w-xl">
      <div className="space-y-8">
        <p className="text-muted">
          Quem pode validar ingressos em <strong className="text-ink">{eventTitle}</strong>.
        </p>

        {createdAccount && (
          <section role="status" className="space-y-4 rounded-block bg-paper-dim p-4">
            <h3 className="font-bold">Conta criada. Guarde os dados de acesso:</h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted">Nome</dt>
                <dd className="break-words font-bold">{createdAccount.name}</dd>
              </div>
              <div>
                <dt className="text-muted">E-mail</dt>
                <dd className="break-all font-bold">{createdAccount.email}</dd>
              </div>
              {createdAccount.password && (
                <div>
                  <dt className="text-muted">Senha</dt>
                  <dd className="break-all font-bold">{createdAccount.password}</dd>
                </div>
              )}
            </dl>
            <Button size="sm" variant="secondary" onClick={copyCredentials}>
              {hasCopied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {hasCopied ? "Copiado" : "Copiar dados de acesso"}
            </Button>
          </section>
        )}

        <form onSubmit={handleCreateGatekeeper} className="space-y-4">
          <h3 className="text-lg font-bold">Nova conta</h3>
          <Input
            label="Nome da pessoa ou do portão"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Portão A ou Roberto Silva"
            error={errors.name?.[0]}
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={autoGenerate}
              onChange={(e) => setAutoGenerate(e.target.checked)}
              className="size-5 shrink-0 accent-ink"
            />
            Gerar e-mail e senha automaticamente
          </label>
          {!autoGenerate && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="E-mail"
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="portaria@empresa.com"
                error={errors.email?.[0]}
              />
              <Input
                label="Senha"
                type="password"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
              />
            </div>
          )}
          <Button type="submit" loading={isCreating} className="w-full sm:w-auto">
            Criar conta
          </Button>
        </form>

        <section>
          <div className="flex items-center justify-between gap-4 border-b border-line pb-2">
            <h3 className="text-lg font-bold">
              Com acesso <span className="tabular-nums text-muted">({gatekeepers.length})</span>
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsLoading(true);
                fetchGatekeepers();
              }}
              disabled={isLoading}
              className="-mr-4"
            >
              <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} aria-hidden="true" />
              Atualizar
            </Button>
          </div>

          {isLoading ? (
            <p className="py-6 text-sm text-muted">Carregando equipe...</p>
          ) : gatekeepers.length === 0 ? (
            <p className="py-6 text-sm text-muted">Ninguém tem acesso ainda. Crie a primeira conta acima.</p>
          ) : (
            <ul className="divide-y divide-line">
              {gatekeepers.map((gk) => (
                <li key={gk.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{gk.name}</p>
                    <p className="truncate text-sm text-muted">{gk.email}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteGatekeeper(gk.id)}
                    loading={deletingId === gk.id}
                    aria-label={`Remover acesso de ${gk.name}`}
                    className="-mr-4 shrink-0 text-danger"
                  >
                    Remover
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
