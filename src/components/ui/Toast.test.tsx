import { act, render, screen } from '@testing-library/react';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

function Trigger({ options }: { options: ToastOptions }) {
  const { show } = useToast();
  return <button onClick={() => show(options)}>show</button>;
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows a toast in a polite live region and auto-dismisses it', () => {
    render(
      <ToastProvider>
        <Trigger options={{ title: 'Added to cart', message: '2 × Smart Watch', durationMs: 3000 }} />
      </ToastProvider>,
    );
    act(() => screen.getByText('show').click());
    expect(screen.getByTestId('toast-region')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('toast')).toHaveTextContent('Added to cart2 × Smart Watch');

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
  });

  it('runs the action and dismisses', () => {
    const onClick = vi.fn();
    render(
      <ToastProvider>
        <Trigger options={{ title: 'Added', action: { label: 'View cart', onClick } }} />
      </ToastProvider>,
    );
    act(() => screen.getByText('show').click());
    act(() => screen.getByRole('button', { name: 'View cart' }).click());
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
  });

  it('keeps at most `max` toasts', () => {
    render(
      <ToastProvider max={2}>
        <Trigger options={{ title: 'Hi' }} />
      </ToastProvider>,
    );
    act(() => {
      for (let i = 0; i < 5; i++) screen.getByText('show').click();
    });
    expect(screen.getAllByTestId('toast')).toHaveLength(2);
  });

  it('throws outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger options={{ title: 'x' }} />)).toThrow(/ToastProvider/);
  });
});
