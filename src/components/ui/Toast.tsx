import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TOAST_DURATION_MS } from '../../config/limits';
import { Icon, type IconName } from './Icon';
import { IconButton } from './IconButton';
import './Toast.css';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastOptions {
  title: string;
  message?: ReactNode;
  tone?: ToastTone;
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

interface ToastItem extends ToastOptions {
  id: number;
}

interface ToastApi {
  show: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const ICONS: Record<ToastTone, IconName> = { success: 'check', warning: 'alert', error: 'alert', info: 'info' };

let nextId = 1;

export interface ToastProviderProps {
  children: ReactNode;
  /** Oldest toasts are dropped beyond this many. */
  max?: number;
}

/** Renders a polite live region; screen readers announce each new toast. */
export function ToastProvider({ children, max = 3 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (options: ToastOptions) => {
      const id = nextId++;
      setToasts((current) => [...current, { ...options, id }].slice(-max));
      return id;
    },
    [max],
  );

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false" data-testid="toast-region">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const { id, title, message, tone = 'success', action, durationMs = TOAST_DURATION_MS } = toast;

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(id), durationMs);
    return () => window.clearTimeout(timer);
  }, [id, durationMs, onDismiss]);

  return (
    <div className={`toast toast--${tone}`} data-testid="toast" data-tone={tone}>
      <Icon name={ICONS[tone]} className="toast__icon" />
      <div className="toast__content">
        <p className="toast__title">{title}</p>
        {message && <p className="toast__message">{message}</p>}
      </div>
      {action && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            action.onClick();
            onDismiss(id);
          }}
        >
          {action.label}
        </button>
      )}
      <IconButton icon="close" size="sm" aria-label="Dismiss notification" onClick={() => onDismiss(id)} />
    </div>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast must be used inside <ToastProvider>');
  return api;
}
