import './Badge.css';

export interface BadgeProps {
  count: number;
  /** Counts above this show as "max+". */
  max?: number;
  /** Hide the badge when the count is zero. */
  hideZero?: boolean;
  'data-testid'?: string;
}

/** Small count bubble. Decorative: give the owning control an aria-label with the count. */
export function Badge({ count, max = 99, hideZero = true, ...rest }: BadgeProps) {
  if (hideZero && count <= 0) return null;
  return (
    <span className="badge" aria-hidden="true" data-count={count} {...rest}>
      {count > max ? `${max}+` : count}
    </span>
  );
}
