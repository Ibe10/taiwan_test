import type { ReactNode } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import './ConfirmDialog.css';

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  message: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` styles the confirm button red and focuses Cancel first. */
  tone?: 'default' | 'danger';
  /** Action in progress: confirm shows a spinner and the dialog cannot be dismissed. */
  busy?: boolean;
  confirmDisabled?: boolean;
  /** Inline error or notice shown above the buttons. */
  notice?: ReactNode;
  'data-testid'?: string;
}

export function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  busy = false,
  confirmDisabled = false,
  notice,
  'data-testid': testId = 'confirm-dialog',
}: ConfirmDialogProps) {
  const danger = tone === 'danger';

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      role="alertdialog"
      dismissible={!busy}
      data-testid={testId}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy} autoFocus={danger} data-testid={`${testId}-cancel`}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={busy}
            disabled={confirmDisabled}
            autoFocus={!danger}
            data-testid={`${testId}-confirm`}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="confirm-dialog__message">{message}</div>
      {notice && (
        <p className="confirm-dialog__notice" role="alert" data-testid={`${testId}-notice`}>
          <Icon name="alert" size={18} />
          <span>{notice}</span>
        </p>
      )}
    </Dialog>
  );
}
