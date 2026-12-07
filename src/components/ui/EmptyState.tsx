import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import './EmptyState.css';

export interface EmptyStateProps {
  icon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  tone?: 'neutral' | 'warning';
  'data-testid'?: string;
}

export function EmptyState({ icon = 'info', title, description, action, tone = 'neutral', ...rest }: EmptyStateProps) {
  return (
    <div className={`empty-state empty-state--${tone}`} {...rest}>
      <Icon name={icon} size={32} />
      <p className="empty-state__title">{title}</p>
      {description && <p className="empty-state__description">{description}</p>}
      {action}
    </div>
  );
}
