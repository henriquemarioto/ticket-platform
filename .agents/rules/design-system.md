---
trigger: always_on
description: Diretrizes obrigatórias de UI, Design System, TailwindCSS 4 (@theme), componentes atômicos, acessibilidade e prevenção de repetição de código.
---

# Consistência de UI, Design System e Componentização

Esta regra estabelece os padrões visuais e de componentes para todas as telas do projeto **Ticket Platform**, garantindo máxima consistência e evitando duplicação de estilos e componentes.

## 1. Fonte Única
Cores, tipografia, formas, componentes e telas seguem o `DESIGN.md` da raiz. Consuma somente os tokens do `@theme` em `src/app/globals.css`, sem valores hexadecimais soltos.

## 2. Reúso Obrigatório de Componentes Atômicos (`src/components/ui/`)
**NUNCA crie botões, inputs, modais ou badges inline ad-hoc com classes Tailwind repetidas.** Sempre utilize e componha a partir dos componentes base:
- `<Button>` (`src/components/ui/button.tsx`): Variantes `primary`, `secondary`, `danger`, `outline`, `ghost`; suporte nativo a `loading` (spinner) e `disabled`.
- `<Input>`, `<Select>`, `<Textarea>` (`src/components/ui/input.tsx`): Com label acessível, ícones de prefixo/sufixo e feedback de erro Zod.
- `<Badge>` (`src/components/ui/badge.tsx`): Variantes `success`, `warning`, `danger`, `neutral`.
- `<Modal>` (`src/components/ui/modal.tsx`): Diálogo modal acessível com foco preso, tecla Escape e bloqueio de scroll.
- `<ToastProvider>` e `useToast()` (`src/components/ui/toast.tsx`): Feedback global unificado (`success`, `error`, `warning`, `info`).
- `<Skeleton>` (`src/components/ui/skeleton.tsx`): Placeholders pulsantes durante loading para prevenir Cumulative Layout Shift (CLS).

## 3. Modularização de Telas e DRY (Don't Repeat Yourself)
- Componentes compartilhados de layout vão em `src/components/layout/` (`Navbar`, `Footer`).
- Blocos de tela e domínios específicos vão em `src/components/modules/` (`auth/`, `events/`, `tickets/`, `gatekeeper/`).
- Se um padrão visual (como um card de evento, cabeçalho de seção ou resumo de pedido) for usado em 2 ou mais lugares, extraia-o para um componente modular reutilizável.

## 4. Qualidade Visual e Acessibilidade
- Respeite a lista "Não fazer" e as regras de contraste do `DESIGN.md`.
- Foco visível, navegação completa por teclado e um único `h1` por página.
- Portaria com alvos de toque de no mínimo 48x48px.
