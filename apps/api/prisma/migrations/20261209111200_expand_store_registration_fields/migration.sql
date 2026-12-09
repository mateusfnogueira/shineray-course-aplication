CREATE TYPE "StoreUnitType" AS ENUM ('DEALERSHIP', 'RESELLER', 'SERVICE_CENTER');
CREATE TYPE "StoreBrand" AS ENUM ('SBM', 'SHINERAY', 'SRM');

ALTER TABLE "stores"
ADD COLUMN "group_name" TEXT,
ADD COLUMN "owners" TEXT,
ADD COLUMN "unit_type" "StoreUnitType",
ADD COLUMN "brands" "StoreBrand"[] NOT NULL DEFAULT ARRAY[]::"StoreBrand"[],
ADD COLUMN "address" TEXT,
ADD COLUMN "address_number" TEXT,
ADD COLUMN "neighborhood" TEXT,
ADD COLUMN "zip_code" TEXT,
ADD COLUMN "manager_name" TEXT,
ADD COLUMN "contact_phone" TEXT,
ADD COLUMN "email" TEXT;
