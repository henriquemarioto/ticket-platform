# Módulo 5: Analytics, Cancelamento, Infraestrutura e Qualidade (UC25 a UC31)

Este documento consolida os casos de uso detalhados do módulo.

> [!NOTE]
> **Status do Módulo**: 🟢 OPCIONAL (Recurso Avançado)

---

# Caso de Uso: UC25 - Busca e Filtros Multicritério de Eventos

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC25`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Nome**: Busca e Filtros Multicritério (Categoria, Faixa de Preço, Data, Cidade e Ordenação)
- **Objetivo**: Permitir que os clientes localizem eventos com precisão através de um painel de filtros combináveis (múltiplas categorias, range de preço min/max, seletor de datas e períodos, dropdown de cidades atendidas e ordenação dinâmica por menor preço, maior preço ou data mais próxima).

---

## 2. Atores

- **Cliente / Visitante**: Aplica critérios combinados para encontrar eventos específicos.
- **Engine de Busca (Backend / PostgreSQL)**: Executa queries indexadas com múltiplos filtros combinados em `WHERE` clauses.

---

## 3. Pré-condições e Pós-condições

- **Pré-condição**:
  - O usuário acessa a área de busca ou aplica filtros na vitrine.
- **Pós-condição**:
  - A URL do navegador é sincronizada com os parâmetros de busca (`/events?category=SHOW&city=SP&minPrice=50...`).
  - A listagem de eventos é atualizada instantaneamente sem recarregar a página.

---

## 4. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    actor User as Cliente / Visitante
    participant UI as Painel de Filtros (/events)
    participant API as API de Busca (/api/events/search)
    participant DB as PostgreSQL (Prisma)

    User->>UI: Seleciona Categoria="SHOW", Cidade="São Paulo", PreçoMax=200, Ordenação="price_asc"
    UI->>UI: Atualiza query params na URL (/events?cat=SHOW&city=São+Paulo&maxPrice=200&sort=price_asc)
    UI->>API: GET /api/events/search?category=SHOW&city=São+Paulo&maxPrice=200&sort=price_asc
    API->>DB: Executa query com filtros combinados e cálculo de minPrice nos setores
    DB-->>API: Retorna eventos correspondentes paginados
    API-->>UI: 200 OK { total: 3, events: [...] }
    UI->>User: Renderiza grade de cards atualizada e contador: "3 eventos encontrados"
```

---

## 5. Fluxo Principal de Execução

1. O usuário clica no botão "Filtros" na vitrine de eventos.
2. Um painel expansível / gaveta lateral se abre contendo:
   - **Categorias (Multi-select)**: `Shows`, `Filmes`, `Teatro`, `Festivais`.
   - **Faixa de Preço (Dual Slider / Inputs)**: Preço mínimo (R$) e Preço máximo (R$).
   - **Período de Realização**:
     - Atalhos rápidos: _"Hoje"_, _"Este Fim de Semana"_, _"Este Mês"_.
     - Seletor de intervalo de datas customizado (`Data Início` até `Data Fim`).
   - **Cidade**: Dropdown com cidades que possuem eventos ativos cadastrados.
   - **Ordenação**:
     - _Data mais próxima_ (padrão)
     - _Menor preço_
     - _Maior preço_
     - _Nome (A-Z)_
3. O usuário seleciona os filtros desejados.
4. O front-end sincroniza o estado nos _searchParams_ do Next.js e dispara a requisição com debounce de 300ms.
5. O backend executa a query relacional no banco de dados e retorna os resultados.
6. A página exibe a grade filtrada com chips/tags removíveis para cada filtro ativo (ex: `[Shows x]`, `[Até R$ 200 x]`, `[São Paulo x]`).
7. O usuário pode clicar em "Limpar Todos os Filtros" para restaurar a listagem padrão.

---

## 6. Fluxos Alternativos e Exceções

### Fluxo Alternativo 1: Compartilhamento de Link de Busca Filtrada

- **Cenário**: O usuário copia a URL com os filtros aplicados e envia para um amigo.
- **Comportamento**: Ao abrir a URL, o front-end reidrata os filtros a partir dos parâmetros de busca e renderiza exatamente a mesma seleção de eventos.

---

## 7. Regras de Negócio (RN)

- **RN01 - Consistência de Faixa de Preço**: O `minPrice` não pode ser maior que o `maxPrice`.
- **RN02 - Paginação Eficiente**: Listagens com grande volume de resultados devem suportar paginação com `limit` padrão de 12 itens por página.

---

## 8. Contratos de API

### Requisição: `GET /api/events/search?category=SHOW&city=São%20Paulo&minPrice=50&maxPrice=250&sortBy=price&sortOrder=asc&page=1`

### Resposta de Sucesso: `HTTP 200 OK`

```json
{
  "success": true,
  "pagination": {
    "page": 1,
    "pageSize": 12,
    "totalItems": 3,
    "totalPages": 1
  },
  "events": [
    {
      "id": "evt_rock2026",
      "title": "Festival Indie Rock 2026",
      "category": "SHOW",
      "eventDate": "2026-11-20T20:00:00.000Z",
      "locationName": "Espaço Hall Cultural",
      "city": "São Paulo, SP",
      "minPrice": 120.0,
      "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745"
    }
  ]
}
```

---

## 9. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Busca e Filtros de Eventos
  Como um Cliente
  Eu quero filtrar eventos por múltiplos critérios combinados
  Para encontrar rapidamente opções dentro do meu orçamento e cidade

  Cenário: Aplicação de filtros combinados de categoria e preço
    Dado que existem múltiplos eventos cadastrados
    Quando eu seleciono a categoria "Shows", a cidade "São Paulo" e o preço máximo "R$ 200,00"
    Então a listagem deve exibir apenas os eventos que atendam simultaneamente a todos os critérios
    E os chips dos filtros ativos devem ser exibidos no topo da grade
```

---

# Caso de Uso: UC26 - Painel Analítico e Métricas do Organizador

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC26`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Nome**: Dashboard Analítico de Vendas, Faturamento e Monitoramento de Check-in
- **Objetivo**: Prover ao Organizador uma visão gerencial gráfica e consolidada da performance de seus eventos, detalhando faturamento bruto acumulado, taxa de conversão, percentual de ocupação por setor (pista vs. assentos numerados) e comparecimento da portaria através de consulta e sincronização sob demanda via botão "Atualizar".

---

## 2. Atores

- **Organizador (`ORGANIZER`)**: Consulta métricas financeiras e operacionais para tomada de decisão.
- **Engine de Métricas (Backend / Aggregations)**: Realiza cálculos agregados no banco de dados (`SUM`, `COUNT`, `GROUP BY`).

---

## 3. Pré-condições e Pós-condições

- **Pré-condição**:
  - O usuário autenticado possui o papel `ORGANIZER`.
- **Pós-condição**:
  - O painel renderiza gráficos interativos, KPIs numéricos e tabela detalhada de vendas por setor.

---

## 4. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    actor Org as Organizador
    participant UI as Dashboard (/organizer/analytics)
    participant API as API de Analytics (/api/organizer/analytics)
    participant DB as PostgreSQL (Prisma)

    Org->>UI: Acessa /organizer/analytics ou clica em "Ver Analytics" de um evento
    UI->>API: GET /api/organizer/analytics?eventId=evt_rock2026
    API->>DB: Agrega Orders aprovados (SUM totalAmount), ingressos por setor e check-ins na portaria
    DB-->>API: Retorna KPIs e dados de séries temporais
    API-->>UI: 200 OK { metrics: {...}, sectorsDistribution: [...], checkInRate: {...} }
    UI->>Org: Renderiza gráficos de barras/pizza, cards de receita e taxa de comparecimento
```

---

## 5. Fluxo Principal de Execução

1. O organizador acessa o painel de métricas em `/organizer/analytics` (tela padrão no login do perfil Organizador).
2. A tela exibe um seletor de evento (com opção de "Todos os Eventos" ou evento específico).
3. O painel renderiza os **KPIs Principais (Cards de Topo)**:
   - 💰 **Receita Bruta Total**: Ex: `R$ 38.200,00` (soma de todos os pedidos aprovados).
   - 🎟️ **Total de Ingressos Vendidos**: Ex: `215 / 230` (taxa de ocupação global de `93.4%`).
   - 🚪 **Presença na Portaria**: Ex: `180` check-ins efetuados (`83.7%` de comparecimento dos compradores).
   - 👥 **Ticket Médio**: Ex: `R$ 177,67` por ingresso vendido.
4. **Gráficos Visuais com Recharts**:
   - **Evolução de Vendas no Tempo (`AreaChart`)**: Curva suave com gradiente demonstrando receita e ingressos por dia.
   - **Ocupação e Vendas por Setor (`BarChart`)**: Gráfico de barras comparando capacidade total vs ingressos vendidos por setor (exibido e buscado no banco exclusivamente ao selecionar um evento específico; ordenado por receita decrescente).
   - **Distribuição de Comparecimento (`PieChart` / Donut)**: Fatias detalhando Presentes (check-in realizado), Aguardando Check-in e Vagas Disponíveis.
   - **Tabela Detalhada de Setores**: Listagem dos setores do evento específico ordenada por receita em ordem decrescente.
5. O organizador pode exportar o relatório real baixando arquivo em formato CSV.

---

## 6. Fluxos Alternativos e Exceções

### Fluxo Alternativo 1: Evento Sem Vendas Ainda

- **Cenário**: O evento foi recém-publicado e não possui compras registradas.
- **Comportamento**: Os gráficos exibem estado zero amigável com mensagem: _"Aguardando as primeiras vendas deste evento."_.

---

## 7. Regras de Negócio (RN)

- **RN01 - Isolamento Estrito de Faturamento**: O organizador só pode visualizar métricas e faturamento dos eventos que ele próprio criou (`event.organizerId === user.id`).
- **RN05 - Eventos Cancelados**: Na visão consolidada, eventos `CANCELLED` não entram em capacidade, vagas disponíveis nem ocupação.
- **RN02 - Exclusão de Pedidos Cancelados e Recusados**: Pedidos com status `REJECTED` ou ingressos com status `CANCELLED` são devidamente debitados do faturamento líquido exibido.
- **RN03 - Tela Padrão de Entrada**: A rota `/organizer/analytics` é a tela inicial padrão pós-autenticação para usuários com papel `ORGANIZER`.
- **RN04 - Escopo de Vendas por Setor e Ordenação**: A agregação e listagem de vendas por setor é restrita à visualização de eventos individuais (quando `eventId !== 'all'`), devendo ser ordenada pela receita em ordem decrescente.

---

## 8. Contratos de API

### Requisição: `GET /api/organizer/analytics?eventId=evt_rock2026`

### Resposta de Sucesso: `HTTP 200 OK`

```json
{
  "success": true,
  "events": [
    {
      "id": "evt_rock2026",
      "title": "Festival Indie Rock 2026"
    }
  ],
  "summary": {
    "totalRevenue": 38200.0,
    "totalTicketsSold": 215,
    "totalCapacity": 230,
    "occupancyRate": 93.48,
    "checkedInCount": 180,
    "checkInRate": 83.72,
    "averageTicketPrice": 177.67
  },
  "sectors": [
    {
      "sectorName": "Pista Geral",
      "sold": 185,
      "capacity": 200,
      "available": 15,
      "revenue": 22200.0,
      "occupancyRate": 92.5
    },
    {
      "sectorName": "Plateia VIP Numerada",
      "sold": 30,
      "capacity": 30,
      "available": 0,
      "revenue": 16000.0,
      "occupancyRate": 100.0
    }
  ],
  "salesTimeline": [
    {
      "date": "2026-08-14",
      "formattedDate": "14/08",
      "amount": 22200.0,
      "tickets": 185
    }
  ],
  "attendanceDistribution": [
    { "name": "Presentes (Check-in)", "value": 180 },
    { "name": "Aguardando Entrada", "value": 35 },
    { "name": "Vagas Disponíveis", "value": 15 }
  ]
}
```

---

## 9. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Painel Analítico do Organizador
  Como um Organizador
  Eu quero visualizar métricas consolidadas de vendas e check-in com gráficos Recharts
  Para acompanhar a receita e a taxa de comparecimento do meu evento

  Cenário: Visualização do dashboard analítico com evento filtrado
    Dado que meu evento possui 215 ingressos vendidos e R$ 38.200,00 faturados
    Quando eu acesso a rota "/organizer/analytics?eventId=evt_rock2026"
    Então o sistema deve exibir o total de receita "R$ 38.200,00"
    E deve exibir a taxa de ocupação de "93.48%"
    E deve renderizar os setores ordenados por receita em ordem decrescente
    E deve renderizar gráficos interativos com a biblioteca Recharts
    E deve permitir exportação real em CSV
```

---

# Caso de Uso: UC27 - Cancelamento de Ingresso com Devolução ao Estoque

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC27`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Nome**: Cancelamento Voluntário de Ingresso pelo Cliente com Devolução Automática ao Estoque
- **Objetivo**: Permitir que o cliente cancele ingressos adquiridos antes da data do evento, invalidando irreversivelmente o voucher e o QR Code no banco de dados, simulando o estorno do valor pago e devolvendo imediatamente a poltrona numerada ou vaga de pista de volta para a vitrine pública de vendas.

---

## 2. Atores

- **Cliente (`CUSTOMER`)**: Solicita o cancelamento de um ingresso específico.
- **Banco de Dados / Transação Atômica**: Transiciona o ingresso para `CANCELLED` e restaura o assento para `AVAILABLE`.

---

## 3. Pré-condições e Pós-condições

- **Pré-condição**:
  - O ingresso pertence ao cliente autenticado.
  - O ingresso está com status `ACTIVE` (não foi utilizado na portaria).
  - A data do evento ainda não ocorreu.
- **Pós-condição**:
  - O `Ticket` muda para status `CANCELLED`.
  - Se assento numerado, o `Seat` muda de `SOLD` para `AVAILABLE` (`isOccupied = false`).
  - Se setor de pista, o campo `availableCapacity` do setor é incrementado em +1.
  - O QR Code passa a ser rejeitado na portaria com o motivo `INVALID_CODE` ("Ingresso Cancelado").

---

## 4. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    actor Cli as Cliente
    participant UI as Painel /my-tickets
    participant API as API de Cancelamento (/api/tickets/:id/cancel)
    participant DB as PostgreSQL (Prisma)

    Cli->>UI: Clica em "Cancelar Ingresso" no voucher
    UI->>Cli: Abre modal de confirmação: "Deseja realmente cancelar este ingresso? Esta ação é irreversível."
    Cli->>UI: Confirma o cancelamento
    UI->>API: POST /api/tickets/:id/cancel
    API->>DB: Inicia Transação Atômica:
    API->>DB: Valida se ticket.customerId == user.id e status == 'ACTIVE' e eventDate > NOW()
    API->>DB: UPDATE tickets SET status='CANCELLED', cancelledAt=NOW() WHERE id = :id
    API->>DB: UPDATE seats SET status='AVAILABLE', isOccupied=false WHERE id = ticket.seatId
    API->>DB: Registra log de reembolso no Order
    DB-->>API: Transação commitada com sucesso
    API-->>UI: 200 OK { success: true, message: "Ingresso cancelado com sucesso e valor estornado." }
    UI->>Cli: Atualiza card do voucher para status "CANCELADO" e exibe toast de sucesso
```

---

## 5. Fluxo Principal de Execução

1. O cliente autenticado acessa `/my-tickets`.
2. No card do ingresso ativo que deseja cancelar, clica no botão secundário **"Cancelar Ingresso"**.
3. Um modal de segurança é exibido:
   - Resumo do ingresso (Evento, Setor, Assento e Valor).
   - Informação de estorno: _"O valor de R$ XXX,XX será estornado no método original de pagamento."_.
   - Aviso de irreversibilidade: _"Após o cancelamento, seu QR Code será desativado e o assento voltará a ficar disponível para outros clientes."_.
4. O cliente clica no botão de confirmação **"Sim, Cancelar Ingresso"**.
5. O front-end dispara `POST /api/tickets/:id/cancel`.
6. O backend valida a regra e executa a transação atômica no banco de dados.
7. O status do ingresso muda para `CANCELLED`, o assento volta a ter status `AVAILABLE` na base de dados e a cota do setor é restaurada. As vendas só são reabertas se o encerramento tiver sido automático por esgotamento (`autoClosed = true`).
8. O modal fecha e o card do ingresso recebe uma sobreposição cinza com badge "Cancelado".
9. Outro visitante que estiver navegando na vitrine pode imediatamente selecionar e comprar aquele assento devolvido.

---

## 6. Fluxos Alternativos e Exceções

### Fluxo de Exceção 1: Tentativa de Cancelar Ingresso Já Utilizado

- **Condição**: O cliente tenta cancelar um ingresso cujo status já é `USED` (já realizou check-in).
- **Comportamento**: A API bloqueia a ação com `400 Bad Request`: _"Não é possível cancelar um ingresso que já foi utilizado na entrada do evento."_.

### Fluxo de Exceção 2: Tentativa de Cancelar Evento Já Realizado

- **Condição**: A data do evento já passou.
- **Comportamento**: O botão de cancelamento fica desabilitado na interface e a API recusa com `400 Bad Request` (_"Cancelamentos só são permitidos antes da realização do evento."_).

---

## 7. Regras de Negócio (RN)

- **RN01 - Bloqueio Pós-Check-in**: Ingressos com status `USED` nunca podem ser cancelados ou estornados.
- **RN02 - Restituição Automática de Estoque**: A devolução do assento ou incremento da cota de pista deve ocorrer obrigatoriamente na mesma transação atômica da mudança de status do ingresso.
- **RN03 - Desativação Imediata do QR Code**: O payload do QR Code cancelado deve ser sumariamente recusado na portaria.

---

## 8. Contratos de API

### Requisição: `POST /api/tickets/tkt_clx123456/cancel`

### Resposta de Sucesso: `HTTP 200 OK`

```json
{
  "success": true,
  "ticketId": "tkt_clx123456",
  "status": "CANCELLED",
  "seatRestored": "A1",
  "refundAmount": 250.0,
  "cancelledAt": "2026-08-14T03:58:00.000Z"
}
```

---

## 9. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Cancelamento de Ingressos com Devolução ao Estoque
  Como um Cliente
  Eu quero cancelar um ingresso que não poderei utilizar
  Para receber meu estorno e liberar a vaga para outro comprador

  Cenário: Cancelamento voluntário de assento numerado antes do evento
    Dado que possuo o ingresso ativo com a poltrona "A1" para um evento futuro
    Quando eu clico em "Cancelar Ingresso" e confirmo a operação
    Então o status do meu ingresso deve mudar para "CANCELLED"
    E a poltrona "A1" deve retornar imediatamente para o status "AVAILABLE" no mapa
    E o QR Code deste ingresso não deve mais permitir entrada na portaria
```

---

# Caso de Uso: UC28 - Atualização Contínua do Mapa de Assentos

## 1. Identificação e Descrição
- **Identificador**: `UC28`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Objetivo**: Refletir reservas, vendas e liberações de outros clientes no mapa aberto, sem recarregar a página.

## 2. Fluxo Principal
1. O cliente abre o mapa de assentos.
2. Enquanto a aba está visível, a tela consulta `GET /api/events/[id]/seats` a cada 5 segundos. Ao voltar para a aba, consulta imediatamente.
3. Assentos ocupados por terceiros ficam indisponíveis. Se um deles estava selecionado, sai da seleção e o cliente é avisado uma vez.
4. Assentos da reserva do próprio cliente são destacados e levam ao checkout.

## 3. Exceções
- **Falha de rede**: o mapa mantém o último estado e tenta de novo no próximo ciclo, sem repetir avisos de erro.
- **Conflito entre consultas**: a reserva atômica retorna `409` e o mapa é atualizado na hora.

## 4. Regras de Negócio
- **RN01 - Privacidade**: A API nunca expõe quem reservou. Retorna apenas `isMine` e, para o dono, o `reservationId`.
- **RN02 - Fonte Única**: O estado vem do banco, sem canal em memória (ADR 0013).

## 5. Critério de Aceite
```gherkin
Cenário: Assento reservado por outro cliente
  Dado que os clientes A e B estão com o mapa aberto
  Quando o cliente A reserva a poltrona "C7"
  Então em até 5 segundos a poltrona "C7" fica indisponível para o cliente B
  E o cliente A não recebe aviso de conflito sobre a própria reserva
```

---

# Caso de Uso: UC29 - Containerização e Orquestração com Docker Compose

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC29`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Nome**: Containerização e Orquestração do Ambiente Completo com Docker Compose
- **Objetivo**: Permitir que desenvolvedores executem todo o ecossistema da aplicação (Aplicação Fullstack Next.js, Banco de Dados PostgreSQL 16 e execução automática de migrações e seed) com um único comando (`docker compose up --build`), garantindo reprodutibilidade idêntica em qualquer sistema operacional sem exigir instalação de dependências locais.

---

## 2. Atores

- **Desenvolvedor**: Inicializa o ambiente com comandos do Docker CLI.
- **Docker Engine / Compose**: Compila as imagens com _multi-stage build_ e orquestra a rede interna e volumes persistentes.

---

## 3. Pré-condições e Pós-condições

- **Pré-condição**:
  - O Docker e o Docker Compose estão instalados na máquina do desenvolvedor.
- **Pós-condição**:
  - Os containers `app` (Next.js) e `postgres` sobem saudáveis na mesma rede virtual.
  - O banco de dados é inicializado, as migrações Prisma são aplicadas e os dados de teste (seed) são carregados automaticamente.
  - A aplicação responde em `http://localhost:3000`.

---

## 4. Diagrama de Sequência de Inicialização

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Desenvolvedor
    participant CLI as Terminal / Docker CLI
    participant Compose as Docker Compose Engine
    participant DBContainer as Container PostgreSQL (Porta 5432)
    participant AppContainer as Container Next.js App (Porta 3000)

    Dev->>CLI: Executa "docker compose up --build"
    CLI->>Compose: Lê docker-compose.yml e Dockerfile
    Compose->>DBContainer: Inicializa container postgres com healthcheck
    Note over DBContainer: Aguarda status "healthy" (pg_isready)
    Compose->>AppContainer: Inicia build multi-stage (deps -> builder -> runner)
    DBContainer-->>Compose: Status HEALTHY confirmado
    Compose->>AppContainer: Dispara script de entrypoint:
    Note over AppContainer: 1. npx prisma db push / migrate deploy<br/>2. npm run db:seed<br/>3. npm run start / node server.js
    AppContainer-->>Compose: Porta 3000 aberta e pronta
    Compose-->>Dev: Exibe logs de sucesso e URL http://localhost:3000
```

---

## 5. Fluxo Principal de Execução

1. O desenvolvedor clona o repositório e navega até a pasta raiz.
2. Executa no terminal:
   ```bash
   docker compose up --build
   ```
3. O Docker Compose cria a rede interna e os volumes para persistência dos dados do banco.
4. O container `postgres` (PostgreSQL 16 Alpine) é iniciado com variáveis de ambiente pré-configuradas.
5. O container `app` aguarda a verificação de saúde do banco de dados (`depends_on.postgres.condition: service_healthy`).
6. Quando o PostgreSQL fica pronto para conexões, o entrypoint do `app` executa:
   - Sincronização do schema com o banco (`npx prisma migrate deploy`).
   - Carga do pipeline de seed (`npm run db:seed`), criando os 4 usuários de teste e o evento modelo.
   - Inicialização do servidor web na porta `3000`.
7. O terminal imprime o resumo de inicialização com as credenciais de teste disponíveis.
8. O desenvolvedor acessa `http://localhost:3000` no navegador e testa a aplicação imediatamente.

---

## 6. Fluxos Alternativos e Exceções

### Fluxo Alternativo 1: Execução em Segundo Plano (Modo Detached)

- **Comando**: `docker compose up -d`
- **Comportamento**: Os containers sobem em background e o usuário pode acompanhar os logs com `docker compose logs -f app`.

---

## 7. Regras de Negócio e Infraestrutura (RN)

- **RN01 - Multi-Stage Build**: O `Dockerfile` deve conter estágios separados (`base`, `dependencies`, `builder`, `runner`) com usuário não-root (`USER nextjs`) para otimização de tamanho de imagem e segurança em produção.
- **RN02 - Persistência em Volume Nomeado**: Os dados do banco de dados relacional devem ser montados em um volume nomeado (`postgres_data`) para preservar o estado caso o container seja reiniciado.
- **RN03 - Carga Automática de Seed no Boot**: O container da aplicação deve garantir que os dados de teste estejam presentes sem intervenção manual do usuário. O seed do boot roda somente se não houver nenhum evento no banco; reiniciar o container preserva eventos, pedidos e ingressos. Para recriar os dados com datas novas, executa-se `docker compose exec app npm run db:seed`, que apaga e recria tudo.
- **RN04 - Independência da Nuvem**: O ambiente local usa somente o PostgreSQL do Compose. As URLs de banco e o `APP_ENV` do serviço `app` são definidos no `docker-compose.yml` e prevalecem sobre o `.env`, de modo que nenhuma migração, seed ou consulta local alcance o banco hospedado.

---

## 8. Arquivo `docker-compose.yml`

A definição vigente está em [`docker-compose.yml`](../../docker-compose.yml) e é descrita em [`ENVIRONMENT-AND-INFRASTRUCTURE.md`](../05-devops-and-operations/ENVIRONMENT-AND-INFRASTRUCTURE.md).

---

## 9. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Execução do Ambiente com Docker Compose
  Como um Desenvolvedor
  Eu quero executar "docker compose up --build"
  Para ter toda a aplicação rodando com banco e seed sem configurar nada manualmente

  Cenário: Inicialização completa via Docker Compose
    Dado que possuo o Docker instalado
    Quando eu executo "docker compose up --build" no terminal
    Então o container do PostgreSQL deve iniciar e passar no healthcheck
    E o container da aplicação deve aplicar as migrações e o seed de dados automaticamente
    E a aplicação deve ficar acessível em "http://localhost:3000"

  Cenário: .env com as URLs do banco hospedado
    Dado que o meu ".env" aponta para o banco da nuvem
    Quando eu executo "docker compose up --build" no terminal
    Então a aplicação deve usar somente o PostgreSQL do Docker Compose
```

---

# Caso de Uso: UC30 - Bateria Completa de Testes Automatizados

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC30`
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Nome**: Execução da Suíte Completa de Testes Automatizados (Unitários, Concorrência e E2E)
- **Objetivo**: Fornecer uma suíte automatizada de testes robusta cobrindo os pontos críticos do sistema: testes unitários (criptografia HMAC e regras RBAC), testes de integração e concorrência (prevenção de _double-booking_ e validação dupla na portaria) e testes de ponta a ponta (E2E com Playwright) cobrindo a jornada completa: Login -> Escolha de Evento -> Reserva de Assento -> Checkout -> Emissão de Ingresso -> Validação na Portaria.

---

## 2. Atores

- **Engenheiro de Testes / Desenvolvedor**: Dispara os comandos de teste no terminal (`npm test`, `npm run test:e2e`).
- **Framework de Testes (Vitest / Jest & Playwright)**: Executa as asserções e gera relatórios de cobertura.

---

## 3. Pré-condições e Pós-condições

- **Pré-condição**:
  - As dependências do projeto estão instaladas.
- **Pós-condição**:
  - 100% dos testes da suíte são executados com sucesso (status verde / exit code 0).
  - Relatório de cobertura e logs de asserção são impressos no terminal.

---

## 4. Estrutura da Pirâmide de Testes

```mermaid
flowchart TD
    subgraph Suite["Suíte de Testes Automatizados"]
        E2E["Testes E2E (Playwright)<br/>Jornada Principal: Login -> Compra -> QR Code -> Portaria"]
        Integration["Testes de Integração & Concorrência (Vitest)<br/>Race Conditions em Assentos e Catracas Simultâneas"]
        Unit["Testes Unitários (Vitest)<br/>Assinatura HMAC-SHA256, Middleware RBAC e Schemas Zod"]

        Unit --> Integration --> E2E
    end
```

---

## 5. Cenários de Teste Essenciais Cobertos

### 5.1 Testes Unitários (`/tests/unit`)

1. **Assinatura Criptográfica do QR Code**:
   - Geração de payload assinado válido.
   - Verificação de rejeição imediata quando 1 único caractere do hash é alterado.
   - Verificação de integridade com timestamps e chaves secretas distintas.
2. **Middleware e Validação de Papéis (RBAC)**:
   - Permissão de rotas públicas para visitantes anônimos.
   - Bloqueio de clientes acessando `/organizer` (403 Forbidden).
   - Bloqueio de organizadores acessando `/gatekeeper` (403 Forbidden).

### 5.2 Testes de Concorrência e Integração (`/tests/integration`)

1. **Teste de Corrida Anti-Double Booking**:
   - Disparo simultâneo (`Promise.all`) de 10 requisições concorrentes para reservar o mesmo assento `A1`.
   - **Asserção**: Exatamente 1 requisição recebe HTTP 200/201 (Sucesso) e 9 requisições recebem HTTP 409 (Conflito).
2. **Teste de Concorrência na Portaria**:
   - Disparo simultâneo de validação para o mesmo QR Code em duas conexões paralelas.
   - **Asserção**: Exatamente 1 conexão recebe status `VALID` e a outra recebe `ALREADY_USED`.

### 5.3 Testes End-to-End (`/tests/e2e`)

1. **Jornada de Compra e Check-in Ponta a Ponta**:
   - Autenticação como Cliente.
   - Navegação na vitrine e abertura do evento criado pelo próprio teste.
   - Seleção do assento `A1` no mapa interativo.
   - Conclusão do checkout com "Simular pagamento aprovado".
   - Verificação da presença do voucher com QR Code na área "Meus Ingressos".
   - Autenticação como Portaria em outro contexto do navegador.
   - Validação do código do ingresso emitido e verificação do resultado "Válido"; repetir o código mostra "Já utilizado".
   - Verificação com axe-core (WCAG 2.1 AA) em cada tela da jornada, sem violações.

---

## 6. Comandos de Execução

```bash
# Executa todos os testes unitários e de integração
npm test

# Executa testes com relatório de cobertura de código
npm run test:coverage

# Executa a bateria de testes End-to-End com Playwright
npm run test:e2e
```

---

## 7. Regras de Negócio e Qualidade (RN)

- **RN01 - Isolamento de Ambiente de Teste**: Os testes de integração devem executar em banco de dados isolado ou transações com rollback automático para não sujar dados de produção. O E2E usa o banco local `ticket_platform_e2e` (ou `E2E_DATABASE_URL`), recusa host que não seja local, sobe o próprio servidor na porta 3100, cria os dados de que precisa e os apaga no fim.
- **RN02 - Zero Flakiness**: Os testes de concorrência devem utilizar primitivas assíncronas determinísticas para evitar falsos positivos.

---

## 8. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Bateria Completa de Testes Automatizados
  Como um Engenheiro de Software
  Eu quero executar a suíte de testes automatizados
  Para garantir a confiabilidade e integridade das regras críticas da plataforma

  Cenário: Execução bem-sucedida de todos os testes unitários e de concorrência
    Dado que o ambiente de testes está configurado
    Quando eu executo o comando "npm test" no terminal
    Então todos os testes de criptografia HMAC, RBAC, anti-double booking e portaria devem passar com 100% de sucesso
    E o processo deve encerrar com exit code 0
```

---

# Caso de Uso: UC31 - Proteção do Ambiente Público de Demonstração

## Plataforma de Eventos e Ingressos (Fase 3 - Recursos Avançados)

---

## 1. Identificação e Descrição

- **Identificador**: `UC31`
- **Nome**: Proteção do Ambiente Público de Demonstração
- **Classificação**: 🟢 OPCIONAL (Recurso Avançado)
- **Objetivo**: Manter a demonstração aberta a qualquer visitante sem abuso, sem acúmulo de dados e sem que o banco gratuito seja pausado por falta de uso.
- **Atores**: visitante anônimo ou autenticado; agendador da Vercel.
- **Decisão técnica**: [ADR 0015](../02-architecture/ADRS.md).

---

## 2. Regras de Negócio (RN)

- **RN01 - Limite de Requisições por IP**: As ações abaixo têm limite por endereço IP em janela fixa. Acima dele, a API responde `429` com o código `RATE_LIMITED`, o cabeçalho `Retry-After` em segundos e uma mensagem que diz em quanto tempo tentar de novo.

  | Ação | Rotas | Limite |
  | :--- | :--- | :--- |
  | `login` | `POST /api/auth/login` | 20 a cada 10 min |
  | `register` | `POST /api/auth/register` | 5 por hora |
  | `createEvent` | `POST /api/events` | 10 por hora |
  | `updateEvent` | `PUT /api/events/[id]` e `PATCH /api/events/[id]/status`, somadas | 30 por hora |
  | `createGatekeeper` | `POST /api/events/[id]/gatekeepers` | 10 por hora |
  | `reserve` | `POST /api/seats/reserve` e `POST /api/reservations/general-admission`, somadas | 20 a cada 10 min |
  | `checkout` | `POST /api/checkout/process` | 20 a cada 10 min |
  | `catalogSearch` | `GET /api/external-catalog/*`, somadas | 30 por minuto |
  | `gateValidation` | `POST /api/gate/validate` | 120 por minuto |

- **RN02 - Limite Antes do Trabalho Caro**: A verificação é a primeira etapa da rota, antes de comparar senha, chamar API externa ou abrir transação.
- **RN03 - Privacidade do IP**: O banco guarda só um HMAC do IP, nunca o IP. Os contadores vencidos são apagados todos os dias (RN12).
- **RN04 - Origem do IP**: Usa o primeiro valor de `x-forwarded-for`, que a Vercel sobrescreve e o cliente não consegue forjar. Sem esse cabeçalho não há limite, o que só ocorre fora de um servidor HTTP (testes).
- **RN05 - Tamanho dos Dados**: Um evento tem no máximo 10 setores, título de até 120 caracteres e descrição de até 5.000.
- **RN06 - Renovação a Cada 3 Dias**: Nos dias 1, 4, 7 e assim por diante até o 31 de cada mês, entre 4h e 5h de Brasília, uma tarefa apaga eventos, setores, assentos, reservas, pedidos, ingressos, registros da portaria, contadores e **todas as contas que não sejam as quatro de demonstração**. Em seguida recria os eventos de demonstração com datas novas e devolve nome, papel e senha originais às contas de demonstração.
- **RN07 - Tudo ou Nada**: A renovação ocorre em uma única transação. Se falhar, os dados anteriores permanecem.
- **RN08 - Endereços Estáveis**: Os eventos de demonstração mantêm o mesmo identificador em toda renovação, para que links compartilhados continuem abrindo.
- **RN09 - Acesso às Tarefas**: `GET /api/cron/reset-demo` e `GET /api/cron/keep-alive` exigem `Authorization: Bearer <CRON_SECRET>`. Sem a variável configurada ou com valor diferente, respondem `401` e nada é alterado.
- **RN10 - Aviso ao Visitante**: A tela de cadastro informa que o site é uma demonstração e que as contas são apagadas a cada 3 dias.
- **RN11 - Sessão de Conta Apagada**: Uma ação feita com dados que a renovação removeu recebe `409` com o código `DEMO_DATA_RESET` e a orientação de entrar de novo, em vez de `500`.
- **RN12 - Banco em Uso**: Todo dia, entre 5h e 6h de Brasília, `GET /api/cron/keep-alive` apaga os contadores de requisições vencidos. Essa gravação conta como atividade no plano gratuito do Supabase, que não garante que isso evite a pausa.
- **RN13 - Portaria Sempre Testável**: Quatro eventos de demonstração ficam com os portões abertos desde a renovação e só começam no quarto dia, para que um visitante possa comprar e validar um ingresso em qualquer momento do ciclo.
- **RN14 - Eventos de Demonstração Protegidos**: Os eventos do catálogo de demonstração, reconhecidos pelo identificador que começa com `demo-`, não podem ser editados, mudar de status nem perder o operador de portaria oficial, nem pela conta de organizador de teste, cuja senha é pública. A API responde `403` com o código `DEMO_EVENT_LOCKED` e a mensagem "Este evento faz parte da demonstração e não pode ser alterado. Crie o seu para testar.". No painel do organizador, esses eventos mostram "Evento de demonstração" no lugar das ações de editar e alterar status, e a página de edição deles volta para o painel. Vendas, relatórios e a criação de contas de portaria continuam disponíveis, e eventos criados por visitantes não mudam de comportamento.
- **RN15 - Linguagem Imprópria**: Todo texto livre que o sistema grava é recusado se tiver palavrão, insulto discriminatório ou termo sexual explícito, em português ou inglês.
  - **Campos**: nome e e-mail do cadastro; título, descrição, local, rua, número, bairro e cidade do evento; nome do setor e das fileiras; nome e e-mail da conta de portaria; motivo da recusa no pagamento simulado. A senha nunca é verificada.
  - **Comparação**: por palavra inteira, sem diferenciar maiúsculas nem acentos, e também com letras repetidas, trocadas por números ou símbolos, ou separadas uma a uma por espaço ou pontuação. Palavras comuns que contêm um termo da lista, como "computador" e "disputa", e sobrenomes como "Pinto" são aceitos.
  - **Resposta**: `400`, com a mensagem "Este texto tem linguagem imprópria. Reescreva para continuar." no campo correspondente. O formulário mostra a mesma mensagem antes de enviar.
  - **Limite conhecido**: é uma lista de termos, sem análise de contexto. Ofensas sem palavras da lista ou com a palavra partida em sílabas passam e somem na renovação (RN06). Usos raros e legítimos de um termo da lista, como "efeito retardado", são recusados.
- **RN16 - Aviso de Portfólio**: Na primeira visita, em qualquer página, um modal avisa que o site é um projeto de portfólio e não vende ingressos de verdade: os eventos não estão à venda, nada é cobrado e os ingressos não valem. Fechar de qualquer forma (botão, X, `Esc` ou clique fora) conta como leitura, e o aviso não volta naquele navegador. Se o navegador bloquear o armazenamento local, o aviso fecha normalmente e reaparece ao recarregar a página.
- **RN17 - Autoria**: O rodapé identifica quem desenvolveu o projeto, Paulo Marioto, com o ícone do portfólio e um link para `https://paulomarioto.vercel.app`, que abre em outra aba. Aparece para todos os perfis, inclusive a portaria.

---

## 3. Critérios de Aceite (BDD / Gherkin)

```gherkin
Funcionalidade: Proteção do ambiente público de demonstração

  Cenário: Excesso de tentativas de login
    Dado que um IP fez 20 tentativas de login nos últimos 10 minutos
    Quando ele tenta mais uma vez
    Então a API responde 429 com "RATE_LIMITED" e "Retry-After"
    E outro IP continua conseguindo entrar

  Cenário: Requisições simultâneas não furam o limite
    Dado um limite de 20 requisições
    Quando 30 requisições do mesmo IP chegam ao mesmo tempo
    Então exatamente 20 são aceitas

  Cenário: Renovação dos dados
    Dado que visitantes criaram contas, eventos e pedidos
    Quando a tarefa roda com o segredo correto
    Então restam só as quatro contas e os eventos de demonstração, com datas futuras e estoque completo

  Cenário: Compra e validação no fim do ciclo
    Dado que os dados foram renovados há 3 dias
    Quando um cliente compra um ingresso de um evento com portões abertos
    Então a portaria consegue validá-lo na hora

  Cenário: Tentativa de alterar um evento de demonstração
    Dado que entrei com a conta de organizador de teste
    Quando tento editar ou cancelar o evento "demo-festival-indie-rock"
    Então a API responde 403 com "DEMO_EVENT_LOCKED" e o evento não muda

  Cenário: Texto impróprio em um evento
    Dado que sou organizador
    Quando crio um evento com um palavrão no nome de um setor
    Então a API responde 400, o campo do setor é apontado e nada é gravado

  Cenário: Aviso na primeira visita
    Dado que nunca abri o site neste navegador
    Quando abro qualquer página
    Então vejo o aviso de que o site é um portfólio e não vende ingressos de verdade
    E depois de fechar, o aviso não aparece nas próximas páginas nem ao recarregar

  Cenário: Chamada sem o segredo
    Quando alguém chama "/api/cron/reset-demo" sem o segredo correto
    Então a API responde 401 e nenhum dado muda
```

---
