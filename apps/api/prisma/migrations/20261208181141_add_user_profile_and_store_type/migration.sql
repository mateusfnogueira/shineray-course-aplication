CREATE TYPE "StoreType" AS ENUM ('CAR', 'MOTORCYCLE', 'PARTS');

ALTER TABLE "stores"
ADD COLUMN "type" "StoreType";

ALTER TABLE "users"
ADD COLUMN "cpf" TEXT,
ADD COLUMN "admission_date" DATE;

CREATE UNIQUE INDEX "users_cpf_key" ON "users"("cpf");
