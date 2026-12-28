-- Eventos já encerrados ficam com false: não há registro de quem os encerrou,
-- então um cancelamento não reabre as vendas deles sem ação do organizador.
ALTER TABLE "events" ADD COLUMN "autoClosed" BOOLEAN NOT NULL DEFAULT false;
