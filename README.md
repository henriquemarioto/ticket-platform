# Ticket Platform

🌐 **Demonstração online:** [https://ticket-platform-sooty.vercel.app](https://ticket-platform-sooty.vercel.app)

> 📖 **Leitura Recomendada**: Confira o **[Relato Técnico & Evolução do Projeto](./docs/PROJECT-EVOLUTION-AND-STORY.md)** para entender a visão inicial, o que mudou ao longo do desenvolvimento, dificuldades com APIs externas, decisões de backend/design e o uso do Graphify.

Bem-vindo ao repositório principal da **Plataforma de Eventos e Ingressos**, um projeto de portfólio.

Este projeto é uma plataforma full-stack moderna construída com **Next.js 16 (App Router)**, **TypeScript**, **TailwindCSS 4** e **Prisma ORM** (PostgreSQL). A plataforma permite a criação de eventos, reserva de ingressos (Pista e Assentos Numerados) com prevenção de *double-booking*, geração de QR Codes seguros via HMAC, além de um sistema de portaria e check-in contínuo (WebRTC).

## 📖 Documentação Oficial

Toda a arquitetura, regras de negócio, wireframes, modelagem de banco de dados e requisitos técnicos estão detalhadamente documentados na pasta `docs/`.

👉 **[Acesse a Documentação Completa (Índice Mestre)](./docs/README.md)**

### Guias de Destaque
- 📖 **[Relato Técnico & Evolução do Projeto](./docs/PROJECT-EVOLUTION-AND-STORY.md)**: Visão sobre o que foi planejado, mudanças técnicas e decisões.
- 🚀 **[Setup & Execução Local](./docs/05-devops-and-operations/ENVIRONMENT-AND-INFRASTRUCTURE.md)**: Como rodar a aplicação e o banco de dados via Docker.
- 🏗️ **[Arquitetura e Modelagem](./docs/02-architecture/ARCHITECTURE-OVERVIEW.md)**: Desenho da solução, C4 Model e diagrama ERD.
- 🎨 **[Design](./DESIGN.md)**: Identidade editorial, tokens, componentes e regras de uso.
- 🎟️ **[Casos de Uso](./docs/01-use-cases/README.md)**: Fluxos de autenticação, vendas, reservas, portaria e mais.

---

## 🛠️ Tecnologias Principais

- **Framework**: Next.js (App Router, Server Actions, Route Handlers)
- **Linguagem**: TypeScript (`strict: true`)
- **Estilização**: TailwindCSS 4 (Utility-first, design system com variáveis nativas)
- **Banco de Dados**: PostgreSQL
- **ORM**: Prisma (Migrações e Tipagem)
- **Validação**: Zod
- **Autenticação**: RBAC com JWT e Sessões Seguras

---

## 🚀 Como Iniciar (Resumo)

Você pode executar a aplicação utilizando o **Docker Compose** para orquestrar toda a stack (banco + app).

---

1. **Configurar as variáveis de ambiente**:
   ```bash
   cp .env.example .env
   ```

2. **Subir toda a stack (Aplicação Next.js + PostgreSQL)**:
   ```bash
   docker compose up -d --build
   ```
   *(ou `docker compose up -d` caso a imagem já tenha sido construída)*

   O banco é um PostgreSQL local em container (porta `5433` no host). Não é preciso conta no Supabase: o Compose sempre usa o banco local, mesmo que o `.env` tenha URLs da nuvem.

> [!NOTE]
> As migrações do banco e o seed inicial de demonstração (se a base estiver vazia) são executados automaticamente durante a inicialização do container apenas em ambientes de desenvolvimento/staging. Em ambientes de produção (`APP_ENV=production` ou `NODE_ENV=production`), a execução do seed de teste é pulada automaticamente por segurança.

A aplicação estará disponível em **[http://localhost:3000](http://localhost:3000)**.

---

## 🧪 Testes

Com o PostgreSQL do Compose no ar (`docker compose up -d postgres`) e as dependências instaladas (`npm install`):

```bash
npm test           # unitários e de integração (Vitest)
npm run test:e2e   # jornada de compra e portaria no navegador (Playwright e axe-core)
```

Na primeira vez, instale o navegador do E2E com `npx playwright install chromium`. O E2E cria e usa o banco local `ticket_platform_e2e`, separado do banco da aplicação, e sobe o próprio servidor na porta 3100. As duas suítes recusam bancos que não sejam locais.

---

Para mais detalhes sobre a arquitetura e guias operacionais, consulte a [Documentação Oficial](./docs/README.md).
