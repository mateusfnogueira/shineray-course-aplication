import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Layers,
  Store,
  Users,
  Library,
  UploadCloud,
  type LucideIcon,
} from 'lucide-react';
import { UserRole } from '@compliance/shared';
import type { UserProfileDto } from '@/lib/auth.types';
import type {
  DashboardRegistrationDto,
  MasterDashboardDto,
  StoreDashboardDto,
} from '@/lib/dashboard';

async function getUser(): Promise<UserProfileDto | null> {
  const store = await cookies();
  const token = store.get('access_token')?.value;
  if (!token) return null;
  try {
    const res = await fetch(
      `${process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'}/api/v1/auth/me`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    );
    if (!res.ok) return null;
    return res.json() as Promise<UserProfileDto>;
  } catch {
    return null;
  }
}

async function fetchDashboard(
  role: string,
  token: string,
): Promise<MasterDashboardDto | StoreDashboardDto | null> {
  const url =
    role === UserRole.MASTER_ADMIN
      ? `${process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'}/api/v1/dashboard/master`
      : `${process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'}/api/v1/dashboard/store`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json() as Promise<MasterDashboardDto | StoreDashboardDto>;
  } catch {
    return null;
  }
}

// ─── Mini components ──────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
}): React.JSX.Element {
  return (
    <div className="min-h-[84px] rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-red-50 p-2 text-[#E31E24]">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <p className="min-w-0 truncate text-xs text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1 text-xl font-bold leading-tight text-neutral-900">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

function DashboardHeading({ userName }: { userName: string }): React.JSX.Element {
  const firstName = userName.trim().split(/\s+/)[0] || 'Master';
  const date = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-neutral-900">Bom dia, {firstName}!</h1>
        <p className="mt-1 text-xs capitalize text-muted-foreground">{date}</p>
      </div>
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-medium text-emerald-700">
        Sistema operacional
      </span>
    </div>
  );
}

function QuickActions({ isMaster }: { isMaster: boolean }): React.JSX.Element {
  const actions: Array<{
    label: string;
    description: string;
    href: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Importar usuários',
      description: 'Upload de planilha CSV',
      href: '/admin/users/import',
      icon: UploadCloud,
    },
    {
      label: 'Criar curso',
      description: 'Novo módulo de treinamento',
      href: '/admin/courses/new',
      icon: BookOpen,
    },
    isMaster
      ? {
          label: 'Criar trilha',
          description: 'Sequência de cursos',
          href: '/admin/trails/new',
          icon: Layers,
        }
      : {
          label: 'Ver relatórios',
          description: 'Acompanhe o desempenho da unidade',
          href: '/admin/reports/courses',
          icon: Store,
        },
  ];

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
      <h2 className="mb-2 text-xs font-semibold text-neutral-900">Ações rápidas</h2>
      <div className="space-y-1.5">
        {actions.map(({ label, description, href, icon: Icon }, index) => (
          <Link
            key={href}
            href={href}
            className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
              index === 0
                ? 'bg-[#E31E24] text-white hover:bg-red-700'
                : 'border border-neutral-200 text-neutral-800 hover:border-red-200 hover:bg-red-50'
            }`}
          >
            <span
              className={`rounded-md p-1.5 ${index === 0 ? 'bg-white/15' : 'bg-red-50 text-[#E31E24]'}`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold">{label}</span>
              <span
                className={`block truncate text-[9px] ${index === 0 ? 'text-white/75' : 'text-neutral-500'}`}
              >
                {description}
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}

function RecentRegistrations({ users }: { users: DashboardRegistrationDto[] }): React.JSX.Element {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-neutral-900">Últimos usuários cadastrados</h2>
        <Link
          href="/admin/users"
          className="shrink-0 text-[10px] font-medium text-[#E31E24] hover:underline"
        >
          Ver todos →
        </Link>
      </div>
      {users.length > 0 ? (
        <div className="divide-y divide-neutral-100">
          {users.slice(0, 5).map((user) => (
            <div key={user.id} className="flex items-center gap-2.5 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-[9px] font-semibold text-[#E31E24]">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-neutral-900">{user.name}</p>
                <p className="truncate text-[9px] text-neutral-500">
                  {user.role.replace(/_/g, ' ').toLowerCase()}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[9px] text-neutral-400">
                  {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(
                    new Date(user.createdAt),
                  )}
                </p>
                <Link
                  href={`/admin/users/${user.id}`}
                  className="text-[9px] font-medium text-[#E31E24] hover:underline"
                >
                  Ver perfil →
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-xs text-muted-foreground">Nenhum cadastro recente.</p>
      )}
    </section>
  );
}

// ─── Master dashboard ─────────────────────────────────────────────────────────

function MasterDashboardView({
  data,
  userName,
}: {
  data: MasterDashboardDto;
  userName: string;
}): React.JSX.Element {
  const { overview } = data;

  return (
    <div className="space-y-4">
      <DashboardHeading userName={userName} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        <MetricCard label="Usuários ativos" value={overview.activeStudents} icon={Users} />
        <MetricCard label="Cursos publicados" value={overview.publishedCourses} icon={BookOpen} />
        <MetricCard label="Trilhas ativas" value={overview.activeTrails} icon={Layers} />
        <MetricCard
          label="Materiais na biblioteca"
          value={overview.libraryMaterials}
          icon={Library}
        />
        <MetricCard label="Unidades cadastradas" value={overview.totalStores} icon={Store} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,2fr)]">
        <QuickActions isMaster />
        <RecentRegistrations users={data.recentRegistrations} />
      </div>
    </div>
  );
}

// ─── Store dashboard ──────────────────────────────────────────────────────────

function StoreDashboardView({
  data,
  userName,
}: {
  data: StoreDashboardDto;
  userName: string;
}): React.JSX.Element {
  const { overview } = data;
  return (
    <div className="space-y-4">
      <DashboardHeading userName={userName} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        <MetricCard label="Total de alunos" value={overview.totalStudents} icon={Users} />
        <MetricCard label="Alunos ativos" value={overview.activeStudents} icon={Users} />
        <MetricCard
          label="Cursos disponíveis"
          value={overview.availableCourses}
          sub={`${overview.requiredCourses} obrigatórios`}
          icon={BookOpen}
        />
        <MetricCard label="Conclusão" value={`${overview.completionRate}%`} icon={Layers} />
        <MetricCard
          label="Alunos com pendências"
          value={overview.studentsWithPendingRequired}
          icon={Library}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,2fr)]">
        <QuickActions isMaster={false} />
        <RecentRegistrations users={data.recentRegistrations} />
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDashboardPage(): Promise<React.JSX.Element> {
  const cookieStore = await cookies();
  const token = cookieStore.get('access_token')?.value ?? '';
  const user = await getUser();

  if (!user) redirect('/login');

  const data = await fetchDashboard(user.role, token);

  if (!data) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar os dados. Tente novamente.
        </p>
      </div>
    );
  }

  if (user.role === UserRole.MASTER_ADMIN) {
    return <MasterDashboardView data={data as MasterDashboardDto} userName={user.name} />;
  }

  return <StoreDashboardView data={data as StoreDashboardDto} userName={user.name} />;
}
