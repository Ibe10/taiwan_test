import { useEffect, useId, useRef, type FormEvent } from 'react';
import { SEARCH_DEBOUNCE_MS } from '../../config/limits';
import { useDebounce } from '../../lib/useDebounce';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import './SearchInput.css';

export interface SearchInputProps {
  /** Raw text in the box (controlled, so a parent can clear it). */
  value: string;
  onChange: (value: string) => void;
  /** Receives the trimmed query once typing pauses for `delayMs`. */
  onSearch: (query: string) => void;
  delayMs?: number;
  label?: string;
  placeholder?: string;
  'data-testid'?: string;
}

export function SearchInput({
  value,
  onChange,
  onSearch,
  delayMs = SEARCH_DEBOUNCE_MS,
  label = 'Search products',
  placeholder = 'Search products…',
  'data-testid': testId = 'search-input',
}: SearchInputProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const debounced = useDebounce(value.trim(), delayMs);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    onSearchRef.current(debounced);
  }, [debounced]);

  // Enter closes the on-screen keyboard; the debounce has already run or will.
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    input.current?.blur();
  };

  return (
    <form role="search" className="search-input" onSubmit={handleSubmit}>
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <Icon name="search" className="search-input__icon" />
      <input
        ref={input}
        id={id}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
      />
      {value && (
        <IconButton
          icon="close"
          size="sm"
          aria-label="Clear search"
          className="search-input__clear"
          onClick={() => {
            onChange('');
            onSearchRef.current('');
            input.current?.focus();
          }}
        />
      )}
    </form>
  );
}
