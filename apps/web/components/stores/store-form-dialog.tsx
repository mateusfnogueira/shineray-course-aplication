'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@compliance/ui';
import {
  BrazilianState,
  StoreBrand,
  StoreRegion,
  StoreType,
  StoreUnitType,
} from '@compliance/shared';
import { createStoreSchema } from '@compliance/validation';
import type { CreateStoreInput } from '@compliance/validation';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { createStore, getStore, updateStore } from '@/lib/stores';

const emptyValues: Partial<CreateStoreInput> = {
  name: '',
  groupName: '',
  owners: '',
  document: '',
  address: '',
  addressNumber: '',
  neighborhood: '',
  city: '',
  zipCode: '',
  managerName: '',
  contactPhone: '',
  email: '',
  brands: [],
  active: true,
};

const unitTypeLabels: Record<StoreUnitType, string> = {
  [StoreUnitType.DEALERSHIP]: 'Concessionária',
  [StoreUnitType.RESELLER]: 'Revenda',
  [StoreUnitType.SERVICE_CENTER]: 'Assistência técnica',
};

type StoreFormDialogProps = {
  open: boolean;
  storeId?: string;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
};

export function StoreFormDialog({
  open,
  storeId,
  onOpenChange,
  onSaved,
}: StoreFormDialogProps): React.JSX.Element {
  const [serverError, setServerError] = useState<string | null>(null);
  const storeQuery = useQuery({
    queryKey: ['store', storeId],
    queryFn: () => {
      if (!storeId) throw new Error('ID da loja não informado');
      return getStore(storeId);
    },
    enabled: open && Boolean(storeId),
  });

  const form = useForm<CreateStoreInput>({
    resolver: zodResolver(createStoreSchema),
    defaultValues: emptyValues,
  });
  const { reset } = form;

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (!storeId) {
      reset(emptyValues);
      return;
    }
    if (!storeQuery.data) return;

    const store = storeQuery.data;
    reset({
      name: store.name,
      groupName: store.groupName ?? '',
      owners: store.owners ?? '',
      code: store.code,
      type: store.type ?? undefined,
      unitType: store.unitType ?? undefined,
      brands: store.brands,
      document: store.document?.replace(/\D/g, '') ?? '',
      address: store.address ?? '',
      addressNumber: store.addressNumber ?? '',
      neighborhood: store.neighborhood ?? '',
      city: store.city ?? '',
      state: Object.values(BrazilianState).find((state) => state === store.state),
      zipCode: store.zipCode?.replace(/\D/g, '') ?? '',
      region: Object.values(StoreRegion).find((region) => region === store.region),
      managerName: store.managerName ?? '',
      contactPhone: store.contactPhone?.replace(/\D/g, '') ?? '',
      email: store.email ?? '',
      active: store.active,
    });
  }, [open, storeId, storeQuery.data, reset]);

  async function onSubmit(values: CreateStoreInput): Promise<void> {
    setServerError(null);
    const payload = {
      ...values,
      document: values.document.replace(/\D/g, ''),
      zipCode: values.zipCode.replace(/\D/g, ''),
      contactPhone: values.contactPhone.replace(/\D/g, ''),
    };

    try {
      if (storeId) {
        await updateStore(storeId, payload);
      } else {
        await createStore(payload);
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Erro ao salvar loja');
    }
  }

  const isEditing = Boolean(storeId);
  const isLoadingStore = isEditing && storeQuery.isLoading;
  const storeLoadError =
    isEditing && storeQuery.isError
      ? storeQuery.error instanceof Error
        ? storeQuery.error.message
        : 'Erro ao carregar os dados da loja'
      : null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[min(94vw,800px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-background shadow-xl">
          <div className="sticky top-0 z-10 flex items-start justify-between border-b bg-background px-6 py-5">
            <div>
              <Dialog.Title className="text-xl font-semibold">
                {isEditing ? 'Editar loja' : 'Cadastrar loja'}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                Preencha os dados da unidade e do responsável local.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Fechar">
                <X className="h-4 w-4" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="px-6 py-5">
            {isLoadingStore ? (
              <p className="py-12 text-center text-sm text-muted-foreground">Carregando dados da loja…</p>
            ) : storeLoadError ? (
              <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {storeLoadError}
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
                  {serverError && (
                    <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {serverError}
                    </div>
                  )}

                  <section className="space-y-4">
                    <h3 className="text-sm font-semibold">Identificação da unidade</h3>
                    <FormField control={form.control} name="groupName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome do grupo *</FormLabel>
                        <FormControl><Input placeholder="Nome do grupo" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="owners" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sócios / proprietários *</FormLabel>
                        <FormControl>
                          <textarea
                            {...field}
                            rows={2}
                            placeholder="Nome dos sócios ou proprietários"
                            className="flex min-h-20 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Loja *</FormLabel>
                          <FormControl><Input placeholder="Nome da loja" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="type" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Categoria da loja *</FormLabel>
                          <FormControl>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={field.value ?? ''}
                              onChange={field.onChange}
                              aria-label="Categoria da loja"
                            >
                              <option value="">Selecione</option>
                              <option value={StoreType.CAR}>Carro</option>
                              <option value={StoreType.MOTORCYCLE}>Moto</option>
                              <option value={StoreType.PARTS}>Peças</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField control={form.control} name="unitType" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tipo de unidade *</FormLabel>
                          <FormControl>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={field.value ?? ''}
                              onChange={field.onChange}
                              aria-label="Tipo de unidade"
                            >
                              <option value="">Selecione</option>
                              {Object.values(StoreUnitType).map((unitType) => (
                                <option key={unitType} value={unitType}>{unitTypeLabels[unitType]}</option>
                              ))}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="document" render={({ field }) => (
                        <FormItem>
                          <FormLabel>CNPJ *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="14 dígitos"
                              inputMode="numeric"
                              maxLength={14}
                              {...field}
                              onChange={(event) => field.onChange(event.target.value.replace(/\D/g, '').slice(0, 14))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </section>

                  <section className="space-y-4 border-t pt-5">
                    <h3 className="text-sm font-semibold">Endereço</h3>
                    <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                      <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Endereço *</FormLabel>
                          <FormControl><Input placeholder="Rua, avenida..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="addressNumber" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número *</FormLabel>
                          <FormControl><Input placeholder="Número" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField control={form.control} name="neighborhood" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bairro *</FormLabel>
                          <FormControl><Input placeholder="Bairro" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="city" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cidade *</FormLabel>
                          <FormControl><Input placeholder="Cidade" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <FormField control={form.control} name="state" render={({ field }) => (
                        <FormItem>
                          <FormLabel>UF *</FormLabel>
                          <FormControl>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={field.value ?? ''}
                              onChange={field.onChange}
                              aria-label="UF"
                            >
                              <option value="">UF</option>
                              {Object.values(BrazilianState).map((state) => (
                                <option key={state} value={state}>{state}</option>
                              ))}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="zipCode" render={({ field }) => (
                        <FormItem>
                          <FormLabel>CEP *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="8 dígitos"
                              inputMode="numeric"
                              maxLength={8}
                              {...field}
                              onChange={(event) => field.onChange(event.target.value.replace(/\D/g, '').slice(0, 8))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="region" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Região *</FormLabel>
                          <FormControl>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={field.value ?? ''}
                              onChange={field.onChange}
                              aria-label="Região"
                            >
                              <option value="">Selecione</option>
                              {Object.values(StoreRegion).map((region) => (
                                <option key={region} value={region}>{region}</option>
                              ))}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </section>

                  <section className="space-y-4 border-t pt-5">
                    <h3 className="text-sm font-semibold">Responsável local</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField control={form.control} name="managerName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gerente responsável *</FormLabel>
                          <FormControl><Input placeholder="Nome do gerente" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="contactPhone" render={({ field }) => (
                        <FormItem>
                          <FormLabel>DDD + telefone *</FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              inputMode="numeric"
                              placeholder="11999999999"
                              maxLength={11}
                              {...field}
                              onChange={(event) => field.onChange(event.target.value.replace(/\D/g, '').slice(0, 11))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail *</FormLabel>
                        <FormControl><Input type="email" placeholder="gerente@loja.com.br" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </section>

                  <section className="space-y-3 border-t pt-5">
                    <FormField control={form.control} name="brands" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Marcas comercializadas * (selecione uma ou mais)</FormLabel>
                        <div className="flex flex-wrap gap-3">
                          {Object.values(StoreBrand).map((brand) => {
                            const checked = field.value?.includes(brand) ?? false;
                            return (
                              <label key={brand} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 accent-primary"
                                  checked={checked}
                                  onChange={(event) => {
                                    const current = field.value ?? [];
                                    field.onChange(
                                      event.target.checked
                                        ? [...current, brand]
                                        : current.filter((value) => value !== brand),
                                    );
                                  }}
                                />
                                {brand}
                              </label>
                            );
                          })}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </section>

                  <FormField control={form.control} name="active" render={({ field }) => (
                    <FormItem className="flex items-center justify-between border-t pt-5">
                      <div>
                        <label htmlFor="store-active" className="text-sm font-medium">
                          Unidade ativa
                        </label>
                        <p className="text-sm text-muted-foreground">Permite que usuários sejam associados à loja.</p>
                      </div>
                      <FormControl>
                        <input
                          id="store-active"
                          type="checkbox"
                          className="h-5 w-5 accent-primary"
                          checked={field.value}
                          onChange={(event) => field.onChange(event.target.checked)}
                        />
                      </FormControl>
                    </FormItem>
                  )} />

                  <div className="flex justify-end gap-2 border-t pt-5">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting
                        ? 'Salvando…'
                        : isEditing
                          ? 'Salvar alterações'
                          : 'Cadastrar loja'}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
