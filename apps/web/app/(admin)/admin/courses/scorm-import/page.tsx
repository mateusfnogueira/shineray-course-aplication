'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@compliance/ui';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { createCourseSchema } from '@compliance/validation';
import type { CreateCourseInput } from '@compliance/validation';
import { importScormCourse } from '@/lib/courses';

export default function ScormImportPage(): React.JSX.Element {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<CreateCourseInput>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
      title: '',
      shortDescription: '',
      description: '',
      estimatedDurationMinutes: 60,
      certificateEnabled: false,
    },
  });

  async function onSubmit(values: CreateCourseInput): Promise<void> {
    if (!file) {
      setServerError('Selecione um pacote SCORM 1.2 no formato ZIP.');
      return;
    }

    setServerError(null);
    const data = new FormData();
    data.append('file', file);
    data.append('title', values.title);
    data.append('shortDescription', values.shortDescription);
    data.append('description', values.description);
    data.append('estimatedDurationMinutes', String(values.estimatedDurationMinutes));
    if (values.minimumPassingScore !== undefined && values.minimumPassingScore !== null) {
      data.append('minimumPassingScore', String(values.minimumPassingScore));
    }
    if (values.maximumAttempts !== undefined && values.maximumAttempts !== null) {
      data.append('maximumAttempts', String(values.maximumAttempts));
    }
    if (values.certificateEnabled) data.append('certificateEnabled', 'true');

    try {
      const course = await importScormCourse(data);
      router.push(`/admin/courses/${course.id}/modules`);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Erro ao importar o pacote SCORM');
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Importar curso SCORM 1.2</h1>
        <Button variant="outline" asChild>
          <Link href="/admin/courses">Cancelar</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pacote e informações do curso</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {serverError}
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="scorm-file" className="text-sm font-medium">
                  Pacote SCORM
                </label>
                <Input
                  id="scorm-file"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setServerError(null);
                  }}
                  aria-describedby="scorm-file-description"
                />
                <p id="scorm-file-description" className="text-xs text-muted-foreground">
                  Arquivo ZIP de até 100 MB com imsmanifest.xml na raiz. O título da tela e a
                  duração são informados abaixo.
                </p>
              </div>

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título do curso</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="shortDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição curta</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição completa</FormLabel>
                    <FormControl>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="estimatedDurationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duração (min)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          {...field}
                          onChange={(event) => field.onChange(Number(event.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="minimumPassingScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nota mínima (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={field.value ?? ''}
                          onChange={(event) =>
                            field.onChange(event.target.value ? Number(event.target.value) : null)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maximumAttempts"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máx. tentativas</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          value={field.value ?? ''}
                          onChange={(event) =>
                            field.onChange(event.target.value ? Number(event.target.value) : null)
                          }
                        />
                      </FormControl>
                      <FormDescription>Opcional</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="certificateEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3 rounded-md border p-3">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value ?? false}
                        onChange={(event) => field.onChange(event.target.checked)}
                      />
                    </FormControl>
                    <FormLabel className="cursor-pointer">Emitir certificado ao concluir</FormLabel>
                  </FormItem>
                )}
              />

              <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
                O curso será criado como rascunho. Cada SCO do manifesto será importado como uma
                aula SCORM.
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Importando…' : 'Importar curso'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
