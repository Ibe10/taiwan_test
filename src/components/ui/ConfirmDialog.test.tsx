import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';

const base = {
  open: true,
  title: 'Remove item?',
  message: 'Remove Smart Watch?',
  onConfirm: () => {},
  onCancel: () => {},
};

describe('ConfirmDialog', () => {
  it('renders nothing when closed', () => {
    render(<ConfirmDialog {...base} open={false} />);
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
  });

  it('is an open, labelled modal', () => {
    render(<ConfirmDialog {...base} />);
    const dialog = screen.getByTestId('confirm-dialog');
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('alertdialog', { name: 'Remove item?' })).toBe(dialog);
  });

  it('calls onConfirm / onCancel from the buttons', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} confirmLabel="Remove" onConfirm={onConfirm} onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('treats Esc (cancel event) as Cancel', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} onCancel={onCancel} />);
    fireEvent(screen.getByTestId('confirm-dialog'), new Event('cancel', { cancelable: true }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('cannot be dismissed while busy', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} busy onCancel={onCancel} />);
    fireEvent(screen.getByTestId('confirm-dialog'), new Event('cancel', { cancelable: true }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByTestId('confirm-dialog-cancel')).toBeDisabled();
    expect(screen.getByTestId('confirm-dialog-confirm')).toBeDisabled();
  });

  it('shows a notice and can disable confirm', () => {
    render(<ConfirmDialog {...base} confirmDisabled notice="Try again in 5s." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Try again in 5s.');
    expect(screen.getByTestId('confirm-dialog-confirm')).toBeDisabled();
  });

  it('closes on a backdrop click but not on a click inside', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} onCancel={onCancel} />);
    fireEvent.mouseDown(screen.getByText('Remove Smart Watch?'));
    fireEvent.click(screen.getByText('Remove Smart Watch?'));
    expect(onCancel).not.toHaveBeenCalled();

    const dialog = screen.getByTestId('confirm-dialog');
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onCancel).toHaveBeenCalledOnce();
  });

});
