import './Spinner.css';

export interface SpinnerProps {
  size?: number;
  /** Text for screen readers; `null` when the parent already announces loading. */
  label?: string | null;
}

export function Spinner({ size = 24, label = 'Loading…' }: SpinnerProps) {
  return (
    <span className="spinner" role={label ? 'status' : undefined} style={{ width: size, height: size }}>
      {label && <span className="visually-hidden">{label}</span>}
    </span>
  );
}
