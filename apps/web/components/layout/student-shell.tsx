'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Menu,
  Bell,
  LayoutDashboard,
  BookOpen,
  AlertCircle,
  PlayCircle,
  CheckCircle2,
  Heart,
} from 'lucide-react';
import type { UserProfileDto } from '@/lib/auth.types';
import { logout } from '@/lib/auth';
import { AppSidebar } from '@/components/layout/app-sidebar';
import type { SidebarNavItem } from '@/components/layout/app-sidebar';

const navItems: readonly SidebarNavItem[] = [
  { href: '/student', label: 'Início', icon: LayoutDashboard, exact: true },
  { href: '/student/catalog', label: 'Catálogo', icon: BookOpen },
  { href: '/student/courses/required', label: 'Obrigatórios', icon: AlertCircle },
  { href: '/student/courses/in-progress', label: 'Em andamento', icon: PlayCircle },
  { href: '/student/courses/completed', label: 'Concluídos', icon: CheckCircle2 },
  { href: '/student/favorites', label: 'Favoritos', icon: Heart },
];

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((word) => word[0]?.toUpperCase() ?? '').join('') || 'U';
}

export function StudentShell({
  user,
  children,
}: {
  readonly user: UserProfileDto;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  async function handleLogout(): Promise<void> {
    await logout().catch(() => undefined);
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <AppSidebar
        items={navItems}
        user={user}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onLogout={() => {
          void handleLogout();
        }}
        collapsed={!sidebarOpen}
        onToggleCollapse={() => setSidebarOpen((previous) => !previous)}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center gap-4 border-b border-neutral-200 bg-white px-4 shadow-sm">
          {/* Mobile: botão de menu */}
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>

          <div className="flex-1" />

          {/* Notificações */}
          <button
            className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100"
            aria-label="Notificações"
          >
            <Bell className="h-5 w-5" aria-hidden />
          </button>

          {/* Informações do usuário */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="hidden flex-col text-left sm:flex">
              <span className="text-sm font-semibold leading-tight text-neutral-900">
                {user.name}
              </span>
              <span className="text-xs leading-tight text-neutral-500">{user.email}</span>
              <span className="text-[11px] font-semibold leading-tight text-red-600 uppercase tracking-wide">
                {user.position ?? 'Aluno'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
