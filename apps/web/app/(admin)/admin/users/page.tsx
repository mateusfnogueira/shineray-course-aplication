'use client';

import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  UploadCloud,
} from 'lucide-react';
import { Button } from '@compliance/ui';
import {
  UserPosition,
  UserRole,
  UserStatus,
} from '@compliance/shared';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { listStores } from '@/lib/stores';
import { listUsers } from '@/lib/users';
import { formatDateTime } from '@/lib/utils';

const positionLabels: Record<string, string> = {
  [UserPosition.SALES]: 'Vendas',
  [UserPosition.MANAGER_ADMINISTRATOR]: 'Gerente/Administrador',
  [UserPosition.MECHANIC]: 'Mecânico',
  [UserPosition.OWNER]: 'Proprietário',
};

const roleLabels: Record<string, string> = {
  [UserRole.MASTER_ADMIN]: 'Master Admin',
  [UserRole.STORE_ADMIN]: 'Admin da Loja',
  [UserRole.STUDENT]: 'Aluno',
};

const statusLabels: Record<UserStatus, string> = {
  [UserStatus.ACTIVE]: 'Ativo',
  [UserStatus.INVITED]: 'Pendente',
  [UserStatus.INACTIVE]: 'Inativo',
  [UserStatus.BLOCKED]: 'Bloqueado',
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

function getVisiblePages(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  return Array.from({ length: 5 }, (_, index) => start + index);
}

export default function UsersPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [position, setPosition] = useState<UserPosition | ''>('');
  const [status, setStatus] = useState<UserStatus | ''>('');
  const [storeId, setStoreId] = useState('');
  const deferredSearch = useDeferredValue(search);

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'users',
      page,
      deferredSearch,
      position,
      status,
      storeId,
    ],
    queryFn: () =>
      listUsers({
        page,
        limit: 8,
        search: deferredSearch || undefined,
        position: position || undefined,
        status: status || undefined,
        storeId: storeId || undefined,
      }),
  });

  const { data: storesData } = useQuery({
    queryKey: ['stores-filter'],
    queryFn: () => listStores({ limit: 100, active: true }),
  });

  function resetPage(): void {
    setPage(1);
  }

  function handleSearch(value: string): void {
    setSearch(value);
    resetPage();
  }

  function handlePosition(value: string): void {
    const positionOption = Object.values(UserPosition).find(
      (option) => option === value,
    );
    setPosition(positionOption ?? '');
    resetPage();
  }

  function handleStatus(value: string): void {
    const statusOption = Object.values(UserStatus).find(
      (option) => option === value,
    );
    setStatus(statusOption ?? '');
    resetPage();
  }

  function handleStore(value: string): void {
    setStoreId(value);
    resetPage();
  }

  const visiblePages = getVisiblePages(page, data?.meta.totalPages ?? 1);
  const redButtonClass =
    'bg-[#E31E24] text-white hover:bg-[#c91a20] hover:text-white';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Lista de usuários</h1>
            {data && (
              <span className="inline-flex h-6 w-[92px] items-center justify-center rounded-md bg-white text-xs font-medium text-[#6A7282]">
                {data.meta.total} usuário{data.meta.total !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="text-[10px] text-[#6A7282]">
            Consulte os usuários da plataforma e gerencie seus acessos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className={redButtonClass}>
            <Link href="/admin/users/import">
              <UploadCloud className="mr-2 h-4 w-4" />
              Importar CSV
            </Link>
          </Button>
          <Button asChild className={redButtonClass}>
            <Link href="/admin/users/new">
              <Plus className="mr-2 h-4 w-4" />
              Novo usuário
            </Link>
          </Button>
        </div>
      </div>

      <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[minmax(260px,1fr)_repeat(3,minmax(160px,180px))]">
        <div className="relative">
          <label htmlFor="user-search" className="sr-only">
            Buscar usuários
          </label>
          <input
            id="user-search"
            type="search"
            placeholder="Buscar por nome ou e-mail..."
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            className="h-10 w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-sm text-[#374151] ring-offset-background placeholder:text-[#9CA3AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <label className="sr-only" htmlFor="store-filter">
          Filtrar por unidade
        </label>
        <div className="relative">
          <select
            id="store-filter"
            value={storeId}
            onChange={(event) => handleStore(event.target.value)}
            className="h-10 w-full appearance-none rounded-[8px] border border-[#D1D5DB] bg-white px-3 pr-10 text-sm text-[#374151] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todos - unidades</option>
            {storesData?.data.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A7282]"
            aria-hidden
          />
        </div>

        <label className="sr-only" htmlFor="position-filter">
          Filtrar por função
        </label>
        <div className="relative">
          <select
            id="position-filter"
            value={position}
            onChange={(event) => handlePosition(event.target.value)}
            className="h-10 w-full appearance-none rounded-[8px] border border-[#D1D5DB] bg-white px-3 pr-10 text-sm text-[#374151] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todos - funções</option>
            {Object.values(UserPosition).map((positionOption) => (
              <option key={positionOption} value={positionOption}>
                {positionLabels[positionOption]}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A7282]"
            aria-hidden
          />
        </div>

        <label className="sr-only" htmlFor="status-filter">
          Filtrar por status
        </label>
        <div className="relative">
          <select
            id="status-filter"
            value={status}
            onChange={(event) => handleStatus(event.target.value)}
            className="h-10 w-full appearance-none rounded-[8px] border border-[#D1D5DB] bg-white px-3 pr-10 text-sm text-[#374151] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todos - status</option>
            {Object.values(UserStatus).map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusLabels[statusOption]}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A7282]"
            aria-hidden
          />
        </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white">
        <Table>
          <TableHeader className="bg-[#F3F4F6]">
            <TableRow className="bg-[#F3F4F6]">
              <TableHead>Usuário</TableHead>
              <TableHead>Função</TableHead>
              <TableHead>Unidade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Último acesso</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Detalhes</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow className="bg-white">
                <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                  Carregando usuários…
                </TableCell>
              </TableRow>
            )}
            {isError && (
              <TableRow className="bg-white">
                <TableCell colSpan={6} className="py-12 text-center text-sm text-destructive">
                  Erro ao carregar usuários.
                </TableCell>
              </TableRow>
            )}
            {!isLoading && !isError && data?.data.length === 0 && (
              <TableEmpty>Nenhum usuário encontrado.</TableEmpty>
            )}
            {data?.data.map((user) => (
              <TableRow key={user.id} className="bg-white">
                <TableCell>
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="flex items-center gap-3 hover:underline"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E31E24]/10 text-xs font-semibold text-[#E31E24]">
                      {getInitials(user.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{user.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell>
                  {user.position
                    ? positionLabels[user.position] ?? user.position
                    : roleLabels[user.role] ?? user.role}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {user.storeName ?? '—'}
                </TableCell>
                <TableCell>
                  <StatusBadge status={user.status} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={`Ver detalhes de ${user.name}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Exibindo {data.data.length} de {data.meta.total} usuários
          </span>
          {data.meta.totalPages > 1 && (
            <nav className="flex items-center gap-1" aria-label="Paginação de usuários">
            <Button
              variant="ghost"
              size="icon"
              disabled={page === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {visiblePages.map((pageNumber) => (
              <Button
                key={pageNumber}
                variant="ghost"
                size="sm"
                onClick={() => setPage(pageNumber)}
                className={
                  pageNumber === page
                    ? 'bg-[#E31E24] text-white hover:bg-[#c91a20] hover:text-white'
                    : ''
                }
                aria-label={`Ir para página ${pageNumber}`}
                aria-current={pageNumber === page ? 'page' : undefined}
              >
                {pageNumber}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="icon"
              disabled={page === data.meta.totalPages}
              onClick={() =>
                setPage((current) => Math.min(data.meta.totalPages, current + 1))
              }
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
