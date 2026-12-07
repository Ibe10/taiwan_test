import { useState, type KeyboardEvent } from 'react';
import { QUANTITY } from '../../config/limits';
import { IconButton } from './IconButton';
import './QuantityStepper.css';

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Accessible name, e.g. "Quantity of Smart Watch". */
  label: string;
  /**
   * Called when "−" is pressed at `min`. If omitted, "−" is disabled at
   * `min`. The cart passes this to ask before removing an item.
   */
  onDecrementBelowMin?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  'data-testid'?: string;
}

/** Clamps to [min, max]; returns null for text that is not a whole number. */
export function parseQuantity(text: string, min: number, max: number): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Math.min(max, Math.max(min, Number.parseInt(trimmed, 10)));
}

/**
 * "−  [ n ]  +" control. The number can be typed directly, so a quantity of
 * 12 takes one edit instead of eleven taps. Typed text is committed on blur
 * or Enter, clamped to [min, max]; anything that is not a number reverts.
 */
export function QuantityStepper({
  value,
  onChange,
  min = QUANTITY.min,
  max = QUANTITY.max,
  label,
  onDecrementBelowMin,
  disabled = false,
  size = 'md',
  'data-testid': testId = 'quantity',
}: QuantityStepperProps) {
  const [draft, setDraft] = useState(String(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // Adopt outside changes (e.g. the same item added again from the grid).
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(String(value));
  }

  const commit = (next: number) => {
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  const commitDraft = () => {
    const parsed = parseQuantity(draft, min, max);
    commit(parsed ?? value);
  };

  const decrement = () => {
    if (value <= min) onDecrementBelowMin?.();
    else commit(value - 1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft();
    } else if (event.key === 'Escape') {
      setDraft(String(value));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (value < max) commit(value + 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (value > min) commit(value - 1);
    }
  };

  return (
    <div className={`stepper stepper--${size}`} role="group" aria-label={label} data-testid={testId}>
      <IconButton
        icon="minus"
        size="sm"
        variant="filled"
        aria-label="Decrease quantity"
        onClick={decrement}
        disabled={disabled || (value <= min && !onDecrementBelowMin)}
        data-testid={`${testId}-decrement`}
      />
      <input
        className="stepper__input"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        enterKeyHint="done"
        aria-label="Quantity"
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, '').slice(0, String(max).length))}
        onBlur={commitDraft}
        onKeyDown={handleKeyDown}
        onFocus={(event) => event.target.select()}
        data-testid={`${testId}-input`}
      />
      <IconButton
        icon="plus"
        size="sm"
        variant="filled"
        aria-label="Increase quantity"
        onClick={() => commit(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        data-testid={`${testId}-increment`}
      />
    </div>
  );
}
