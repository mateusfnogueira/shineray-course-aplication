import { z } from 'zod';
import { UserPosition, UserRole } from '@compliance/shared';

const createUserFields = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  email: z.string().email('E-mail inválido').toLowerCase(),
  role: z.nativeEnum(UserRole),
  storeId: z.string().uuid('ID de loja inválido').nullable().optional(),
  cpf: z.string().optional(),
  phone: z.string().max(20).nullable().optional(),
  position: z.string().max(100).nullable().optional(),
  admissionDate: z.string().optional(),
});

export const createUserSchema = createUserFields.superRefine((user, context) => {
  if (user.role === UserRole.MASTER_ADMIN) return;

  if (!user.storeId) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['storeId'], message: 'Selecione uma loja' });
  }
  if (!user.cpf || !/^\d{11}$/.test(user.cpf)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['cpf'], message: 'Informe um CPF com 11 dígitos' });
  }
  if (!user.phone?.trim() || user.phone.trim().length < 8) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Informe um telefone válido' });
  }
  if (!Object.values(UserPosition).some((position) => position === user.position)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['position'], message: 'Selecione uma função' });
  }
  if (!user.admissionDate || !/^\d{4}-\d{2}-\d{2}$/.test(user.admissionDate)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['admissionDate'], message: 'Informe uma data válida' });
  } else {
    const date = new Date(`${user.admissionDate}T00:00:00.000Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== user.admissionDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['admissionDate'], message: 'Informe uma data válida' });
    }
  }
});

export const updateUserSchema = createUserFields
  .omit({ email: true, role: true })
  .partial()
  .extend({
    cpf: z.string().regex(/^\d{11}$/, 'Informe um CPF com 11 dígitos').nullable().optional(),
    admissionDate: z.string().optional().nullable(),
  });

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
  position: z.string().max(100).nullable().optional(),
});

export const updateUserStatusSchema = z.object({
  active: z.boolean(),
});

export const importUserRowSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().toLowerCase(),
  storeCode: z.string().min(2).max(20),
  position: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ImportUserRow = z.infer<typeof importUserRowSchema>;
