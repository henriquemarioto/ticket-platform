-- Contas que colidiriam após a normalização (ex.: "Ana@x.com" e "ana@x.com") não são alteradas
-- e precisam de decisão manual. Para listá-las:
--   SELECT lower(trim("email")), count(*) FROM "users" GROUP BY 1 HAVING count(*) > 1;
UPDATE "users" AS u
SET "email" = lower(trim(u."email"))
WHERE u."email" <> lower(trim(u."email"))
  AND NOT EXISTS (
    SELECT 1
    FROM "users" other
    WHERE other."id" <> u."id" AND lower(trim(other."email")) = lower(trim(u."email"))
  );
