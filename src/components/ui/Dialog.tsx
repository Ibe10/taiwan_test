import { useEffect, useId, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { IconButton } from './IconButton';
import './Dialog.css';

export interface DialogProps {
  /** The parent owns visibility; the dialog only reports close requests. */
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** `right` turns the dialog into a side drawer (full width on phones). */
  placement?: 'center' | 'right';
  /** When false, Esc, backdrop clicks and the × button are ignored (e.g. while saving). */
  dismissible?: boolean;
  showCloseButton?: boolean;
  role?: 'dialog' | 'alertdialog';
  'data-testid'?: string;
}

/**
 * Modal built on the native <dialog> element + showModal(): the browser
 * provides the top layer, focus containment, inert background and Esc.
 *
 * It closes only on Esc, the × button, or a click whose press AND release
 * both landed on the backdrop. There is deliberately no document-level
 * "click outside" listener: the original page used one, and because the
 * cart re-rendered its buttons on every click, the clicked button was
 * already detached when the listener ran, so the cart closed after each
 * quantity change.
 */
export function Dialog(props: DialogProps) {
  if (!props.open) return null;
  return <OpenDialog {...props} />;
}

function OpenDialog({
  onClose,
  title,
  children,
  footer,
  placement = 'center',
  dismissible = true,
  showCloseButton = true,
  role = 'dialog',
  'data-testid': testId,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressStartedOnBackdrop = useRef(false);
  const latest = useRef({ onClose, dismissible });
  const closingOurselves = useRef(false);

  useEffect(() => {
    latest.current = { onClose, dismissible };
  }, [onClose, dismissible]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    return () => {
      // Our own close() must not be reported as a user close request. In
      // StrictMode (dev) this cleanup runs right after mount, and the
      // asynchronous `close` event would otherwise shut the dialog at once.
      closingOurselves.current = true;
      if (dialog.open) dialog.close();
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
  }, []);

  const requestClose = () => {
    if (latest.current.dismissible) latest.current.onClose();
  };

  // Esc fires `cancel`; keep React in charge of whether the dialog closes.
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    requestClose();
  };

  // The browser may still close the dialog by itself (e.g. repeated Esc).
  // Re-sync instead of leaving React state and the DOM disagreeing.
  const handleNativeClose = () => {
    const dialog = ref.current;
    if (closingOurselves.current) {
      closingOurselves.current = false;
      return;
    }
    // Already reopened (StrictMode remount), or unmounted: nothing to sync.
    if (!dialog || !dialog.isConnected || dialog.open) return;
    if (latest.current.dismissible) latest.current.onClose();
    else dialog.showModal();
  };

  const handlePointerDown = (event: MouseEvent<HTMLDialogElement>) => {
    pressStartedOnBackdrop.current = event.target === event.currentTarget;
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const onBackdrop = event.target === event.currentTarget && pressStartedOnBackdrop.current;
    pressStartedOnBackdrop.current = false;
    if (onBackdrop) requestClose();
  };

  return (
    <dialog
      ref={ref}
      className={`dialog dialog--${placement}`}
      role={role === 'alertdialog' ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      aria-modal="true"
      data-testid={testId}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onMouseDown={handlePointerDown}
      onClick={handleClick}
    >
      <div className="dialog__panel">
        <header className="dialog__header">
          <h2 id={titleId} className="dialog__title">
            {title}
          </h2>
          {showCloseButton && (
            <IconButton
              icon="close"
              aria-label="Close"
              onClick={requestClose}
              disabled={!dismissible}
              data-testid={testId ? `${testId}-close` : undefined}
            />
          )}
        </header>
        <div className="dialog__body">{children}</div>
        {footer && <footer className="dialog__footer">{footer}</footer>}
      </div>
    </dialog>
  );
}
