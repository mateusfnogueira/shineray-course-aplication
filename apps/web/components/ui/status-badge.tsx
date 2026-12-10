import { Badge } from '@compliance/ui';
import { UserStatus } from '@compliance/shared';

interface StatusConfig {
  readonly label: string;
  readonly className: string;
  readonly dotClassName: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  [UserStatus.ACTIVE]: {
    label: 'Ativo',
    className: 'border-transparent bg-[#10B981]/[0.09] text-[#059669]',
    dotClassName: 'bg-[#10B981]',
  },
  [UserStatus.INVITED]: {
    label: 'Pendente',
    className: 'border-transparent bg-[#F59E0B]/[0.10] text-[#D97706]',
    dotClassName: 'bg-[#F59E0B]',
  },
  [UserStatus.INACTIVE]: {
    label: 'Inativo',
    className: 'border-transparent bg-[#F1F2F4] text-[#6A7282]',
    dotClassName: 'bg-[#6A7282]',
  },
  [UserStatus.BLOCKED]: {
    label: 'Bloqueado',
    className: 'border-transparent bg-red-100 text-red-700',
    dotClassName: 'bg-red-600',
  },
};

interface StatusBadgeProps {
  readonly status: UserStatus | string;
}

export function StatusBadge({ status }: StatusBadgeProps): React.JSX.Element {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'border-transparent bg-secondary text-secondary-foreground',
    dotClassName: 'bg-muted-foreground',
  };
  return (
    <Badge variant="secondary" className={config.className}>
      <span
        aria-hidden
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${config.dotClassName}`}
      />
      {config.label}
    </Badge>
  );
}

interface StoreBadgeProps {
  readonly active: boolean;
}

export function StoreStatusBadge({ active }: StoreBadgeProps): React.JSX.Element {
  return (
    <Badge variant={active ? 'success' : 'secondary'}>{active ? 'Ativa' : 'Inativa'}</Badge>
  );
}
