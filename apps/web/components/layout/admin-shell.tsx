'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Store,
  BookOpen,
  BarChart3,
  ScrollText,
  Layers,
  Megaphone,
  Menu,
  UploadCloud,
  Award,
  ClipboardList,
} from 'lucide-react';
import { UserRole } from '@compliance/shared';
import type { UserProfileDto } from '@/lib/auth.types';
import { logout } from '@/lib/auth';
import { AppSidebar } from '@/components/layout/app-sidebar';
import type { SidebarNavItem } from '@/components/layout/app-sidebar';

const navItems: readonly (SidebarNavItem & { readonly roles: readonly UserRole[] })[] = [
  {
    href: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
    exact: true,
  },
  {
    href: '/admin/users',
    label: 'Lista de usuários',
    icon: Users,
    group: 'PESSOAS',
    exact: true,
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/users/import',
    label: 'Importação em massa',
    icon: UploadCloud,
    group: 'PESSOAS',
    exact: true,
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/stores',
    label: 'Unidades da rede',
    icon: Store,
    group: 'PESSOAS',
    roles: [UserRole.MASTER_ADMIN],
  },
  {
    href: '/admin/courses',
    label: 'Cursos',
    icon: BookOpen,
    group: 'CONTEÚDO',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/trails',
    label: 'Trilhas',
    icon: Layers,
    group: 'CONTEÚDO',
    roles: [UserRole.MASTER_ADMIN],
  },
  {
    href: '/admin/announcements',
    label: 'Comunicados',
    icon: Megaphone,
    group: 'COMUNICAÇÃO',
    roles: [UserRole.MASTER_ADMIN],
  },
  {
    href: '/admin/reports',
    label: 'Visão geral',
    icon: BarChart3,
    group: 'RELATÓRIOS',
    exact: true,
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/reports/certificates',
    label: 'Certificados',
    icon: Award,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/reports/courses',
    label: 'Desempenho',
    icon: BarChart3,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/reports/pending',
    label: 'Pendências',
    icon: ClipboardList,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/reports/students',
    label: 'Relatório de usuários',
    icon: Users,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/reports/stores',
    label: 'Exportação por unidade',
    icon: Store,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN],
  },
  {
    href: '/admin/reports/quiz-results',
    label: 'Resultados de testes',
    icon: ClipboardList,
    group: 'RELATÓRIOS',
    roles: [UserRole.MASTER_ADMIN, UserRole.STORE_ADMIN],
  },
  {
    href: '/admin/audit',
    label: 'Auditoria',
    icon: ScrollText,
    group: 'ADMINISTRAÇÃO',
    roles: [UserRole.MASTER_ADMIN],
  },
];

export function AdminHeader({
  user,
  onMenuClick,
}: {
  readonly user: UserProfileDto;
  readonly onMenuClick: () => void;
}): React.JSX.Element {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <header className="flex h-16 items-center gap-3 border-b border-neutral-200 bg-white px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        className="rounded p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="ml-auto flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E31E24] text-xs font-semibold text-white">
          {initials}
        </div>
        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-neutral-900">{user.name}</p>
          <p className="text-xs text-neutral-500">{user.email}</p>
        </div>
      </div>
    </header>
  );
}

export function AdminShell({
  user,
  children,
}: {
  readonly user: UserProfileDto;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const router = useRouter();
  const visibleLinks = navItems
    .filter((item) => item.roles.includes(user.role as UserRole))
    .map(({ roles: _roles, ...item }) => item);

  async function handleLogout(): Promise<void> {
    await logout().catch(() => undefined);
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen bg-[#f3f4f6]">
      <AppSidebar
        items={visibleLinks}
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => {
          void handleLogout();
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <AdminHeader user={user} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-auto p-4 lg:p-6">{children}</main>
        <footer className="flex h-7 shrink-0 items-center justify-between border-t border-neutral-200 bg-white px-4 text-[10px] text-neutral-400 lg:px-6">
          <span>Shineray Treinamentos</span>
          <span>v1.0.0</span>
        </footer>
      </div>
    </div>
  );
}
