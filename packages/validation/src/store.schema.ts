import { z } from 'zod';
import {
  BrazilianState,
  StoreBrand,
  StoreRegion,
  StoreType,
  StoreUnitType,
} from '@compliance/shared';

export const createStoreSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da loja').max(100),
  groupName: z.string().trim().min(2, 'Informe o nome do grupo').max(150),
  owners: z.string().trim().min(2, 'Informe os sócios/proprietários').max(500),
  code: z.string().trim().min(2).max(20).optional(),
  type: z.nativeEnum(StoreType),
  unitType: z.nativeEnum(StoreUnitType),
  document: z.string().regex(/^\d{14}$/, 'Informe um CNPJ com 14 dígitos'),
  address: z.string().trim().min(2, 'Informe o endereço').max(150),
  addressNumber: z.string().trim().min(1, 'Informe o número').max(20),
  neighborhood: z.string().trim().min(2, 'Informe o bairro').max(100),
  city: z.string().trim().min(2, 'Informe a cidade').max(50),
  state: z.nativeEnum(BrazilianState),
  zipCode: z.string().regex(/^\d{8}$/, 'Informe um CEP com 8 dígitos'),
  region: z.nativeEnum(StoreRegion),
  managerName: z.string().trim().min(2, 'Informe o gerente responsável').max(100),
  contactPhone: z
    .string()
    .regex(/^\d{10,11}$/, 'Informe o DDD e um telefone com 10 ou 11 dígitos'),
  email: z.string().trim().email('Informe um e-mail válido').max(254),
  brands: z.array(z.nativeEnum(StoreBrand)).min(1, 'Selecione ao menos uma marca'),
  active: z.boolean().default(true),
});

export const updateStoreSchema = createStoreSchema.partial();

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
