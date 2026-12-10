'use client';

import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@compliance/ui';
import { StatusBadge } from '@/components/ui/status-badge';
import { RoleBadge } from '@/components/ui/role-badge';
import { getUser, resendInvite, updateUserStatus } from '@/lib/users';
import { formatDateTime, formatDate } from '@/lib/utils';
import { StoreType, UserPosition, UserStatus } from '@compliance/shared';

const positionLabels: Record<string, string> = {
  [UserPosition.SALES]: 'Vendas',
  [UserPosition.MANAGER_ADMINISTRATOR]: 'Gerente/Administrador',
  [UserPosition.MECHANIC]: 'Mecânico',
  [UserPosition.OWNER]: 'Proprietário',
};

const storeTypeLabels: Record<string, string> = {
  [StoreType.CAR]: 'Carro',
  [StoreType.MOTORCYCLE]: 'Moto',
  [StoreType.PARTS]: 'Peças',
};

export default function UserDetailPage(): React.JSX.Element {
  const { userId } = useParams<{ userId: string }>();
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId),
  });

  const resendMutation = useMutation({
    mutationFn: resendInvite,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['user', userId] }),
  });

  const statusMutation = useMutation({
    mutationFn: (status: UserStatus) => updateUserStatus(userId, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['user', userId] }),
  });

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Carregando…</div>;
  }

  if (isError || !user) {
    return <div className="text-sm text-destructive">Usuário não encontrado.</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/users">Voltar</Link>
          </Button>
          <Button asChild>
            <Link href={`/admin/users/${userId}/edit`}>Editar</Link>
          </Button>
          {user.status === UserStatus.INVITED && (
            <Button
              variant="outline"
              onClick={() => resendMutation.mutate(user.id)}
              disabled={resendMutation.isPending}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Reenviar convite
            </Button>
          )}
          {user.status === UserStatus.ACTIVE && (
            <Button
              variant="destructive"
              onClick={() => statusMutation.mutate(UserStatus.INACTIVE)}
              disabled={statusMutation.isPending}
            >
              Inativar
            </Button>
          )}
          {user.status === UserStatus.INACTIVE && (
            <Button
              variant="outline"
              onClick={() => statusMutation.mutate(UserStatus.ACTIVE)}
              disabled={statusMutation.isPending}
            >
              Ativar
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informações</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <dt className="text-muted-foreground">E-mail</dt>
            <dd>{user.email}</dd>

            <dt className="text-muted-foreground">CPF</dt>
            <dd>{user.cpf ?? '—'}</dd>

            <dt className="text-muted-foreground">Perfil</dt>
            <dd><RoleBadge role={user.role} /></dd>

            <dt className="text-muted-foreground">Status</dt>
            <dd><StatusBadge status={user.status} /></dd>

            <dt className="text-muted-foreground">Loja</dt>
            <dd>{user.storeName ?? '—'}</dd>

            <dt className="text-muted-foreground">Cidade / Estado</dt>
            <dd>{[user.storeCity, user.storeState].filter(Boolean).join(' / ') || '—'}</dd>

            <dt className="text-muted-foreground">Tipo de loja</dt>
            <dd>{user.storeType ? storeTypeLabels[user.storeType] ?? user.storeType : '—'}</dd>

            <dt className="text-muted-foreground">Função</dt>
            <dd>{user.position ? positionLabels[user.position] ?? user.position : '—'}</dd>

            <dt className="text-muted-foreground">Telefone</dt>
            <dd>{user.phone ?? '—'}</dd>

            <dt className="text-muted-foreground">Data de admissão</dt>
            <dd>{user.admissionDate ? formatDate(user.admissionDate) : '—'}</dd>

            <dt className="text-muted-foreground">Primeiro acesso</dt>
            <dd>{user.firstAccessCompletedAt ? formatDate(user.firstAccessCompletedAt) : '—'}</dd>

            <dt className="text-muted-foreground">Último acesso</dt>
            <dd>{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'}</dd>

            <dt className="text-muted-foreground">Cadastrado em</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
