'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, LogOut, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserProfileDto } from '@/lib/auth.types';

export interface SidebarNavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly exact?: boolean;
  readonly group?: string;
}

interface AppSidebarProps {
  readonly items: readonly SidebarNavItem[];
  readonly user: UserProfileDto;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onLogout: () => void;
  readonly collapsed?: boolean;
  readonly onToggleCollapse?: () => void;
}

function SidebarLink({
  href,
  label,
  icon: Icon,
  exact,
  collapsed,
}: SidebarNavItem & { readonly collapsed: boolean }): React.JSX.Element {
  const pathname = usePathname();
  const isActive = exact ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={cn(
        'flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
        collapsed && 'justify-center px-0',
        isActive ? 'bg-[#E31E24] text-white' : 'text-[#6A7282] hover:bg-[#E31E24] hover:text-white',
      )}
      aria-current={isActive ? 'page' : undefined}
      title={collapsed ? label : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && isActive && <ChevronRight className="ml-auto h-3 w-3 shrink-0" aria-hidden />}
    </Link>
  );
}

export function AppSidebar({
  items,
  user,
  open,
  onClose,
  onLogout,
  collapsed = false,
  onToggleCollapse,
}: AppSidebarProps): React.JSX.Element {
  function renderContent(isCollapsed: boolean, mobile = false): React.JSX.Element {
    return (
      <div className="flex h-full flex-col bg-[#1e1e1e] px-3 py-4">
        <div
          className={cn(
            'mb-4 flex h-10 items-center',
            isCollapsed ? 'justify-center' : 'justify-between',
          )}
        >
          {isCollapsed && !mobile ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="relative flex h-8 w-10 items-center justify-start rounded transition-colors hover:bg-white/10"
              aria-label="Expandir menu lateral"
              aria-expanded={false}
            >
              <Image
                src="/images/shineray-icon-bg-white.png"
                alt="Shineray"
                width={28}
                height={28}
                className="h-7 w-7 object-contain"
              />
              <ChevronRight
                className="absolute -right-1 h-3.5 w-3.5 rounded-full bg-[#1e1e1e] text-[#6A7282]"
                aria-hidden
              />
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <Image
                src="/images/shineray-icon-bg-white.png"
                alt=""
                width={26}
                height={26}
                className="h-[26px] w-[26px] shrink-0 object-contain"
              />
              <Image
                src="/images/shineray-logo-menu-header.png"
                alt="Shineray"
                width={80}
                height={16}
                className="h-4 w-auto object-contain brightness-0 invert"
              />
            </div>
          )}

          {onToggleCollapse && !mobile && !isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded p-1 text-[#6A7282] transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Recolher menu lateral"
              aria-expanded={!isCollapsed}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
          )}

          {mobile && (
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-[#6A7282] hover:bg-[#E31E24] hover:text-white"
              aria-label="Fechar menu"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Navegação principal">
          {items.map((item, index) => (
            <div key={item.href}>
              {!isCollapsed && item.group && item.group !== items[index - 1]?.group && (
                <p className="px-3 pb-1 pt-4 text-[10px] font-semibold tracking-wider text-[#6A7282]">
                  {item.group}
                </p>
              )}
              <SidebarLink {...item} collapsed={isCollapsed} />
            </div>
          ))}
        </nav>

        <div className="mt-4 border-t border-white/10 pt-3">
          {!isCollapsed && (
            <div className="px-3 py-1">
              <p className="truncate text-xs font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-[#6A7282]">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            className={cn(
              'flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[#6A7282] transition-colors hover:bg-[#E31E24] hover:text-white',
              isCollapsed && 'justify-center px-0',
            )}
            aria-label="Sair da plataforma"
            title={isCollapsed ? 'Sair' : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden />
            {!isCollapsed && 'Sair'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[#2a2a2a] transition-[width] duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-[270px]',
        )}
        aria-label="Barra de navegação"
      >
        {renderContent(collapsed)}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={onClose} aria-hidden="true">
          <div className="absolute inset-0 bg-black/50" />
        </div>
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[270px] border-r border-[#2a2a2a] transition-transform duration-200 lg:hidden',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Barra de navegação (mobile)"
      >
        {renderContent(false, true)}
      </aside>
    </>
  );
}
