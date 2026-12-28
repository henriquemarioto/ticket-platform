-- 1. Libera assentos presos: bloqueio vencido sem nenhuma reserva pendente que os devolva.
UPDATE "seats" AS s
SET "status" = 'AVAILABLE', "reservedById" = NULL, "reservedUntil" = NULL
WHERE s."status" = 'RESERVED'
  AND s."reservedUntil" < (now() AT TIME ZONE 'UTC')
  AND NOT EXISTS (
    SELECT 1
    FROM "reservation_items" ri
    JOIN "reservations" r ON r."id" = ri."reservationId"
    WHERE ri."seatId" = s."id" AND r."status" = 'PENDING'
  );

-- 2. availableCapacity dos setores numerados passa a refletir os assentos livres (ADR 0012).
UPDATE "sectors" AS sec
SET "availableCapacity" = LEAST(
  sec."totalCapacity",
  (SELECT COUNT(*)::int FROM "seats" s WHERE s."sectorId" = sec."id" AND s."status" = 'AVAILABLE')
)
WHERE sec."type" = 'NUMBERED_SEATS';
