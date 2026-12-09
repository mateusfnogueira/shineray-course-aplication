import { z } from 'zod';
import { StoreType } from '@compliance/shared';

export const createStoreSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  type: z.nativeEnum(StoreType),
  code: z
    .string()
    .min(2)
    .max(20)
    .toUpperCase()
    .regex(
      /^[A-Z0-9_-]+$/,
      'Código deve conter apenas letras maiúsculas, números, hífens e underscores',
    ),
  document: z.string().max(20).nullable().optional(),
  region: z.string().max(50).nullable().optional(),
    city: z.string().trim().min(2, 'Informe a cidade').max(50),
    state: z.string().trim().length(2, 'Estado deve ter 2 caracteres').toUpperCase(),
});

export const updateStoreSchema = createStoreSchema.partial().extend({
  type: z.nativeEnum(StoreType).nullable().optional(),
    city: z.string().trim().max(50).nullable().optional(),
    state: z.string().trim().length(2, 'Estado deve ter 2 caracteres').toUpperCase().nullable().optional(),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
