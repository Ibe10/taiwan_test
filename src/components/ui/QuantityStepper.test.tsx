import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { parseQuantity, QuantityStepper, type QuantityStepperProps } from './QuantityStepper';

function Harness(props: Partial<QuantityStepperProps> & { initial?: number }) {
  const [value, setValue] = useState(props.initial ?? 1);
  return <QuantityStepper label="Qty" {...props} value={value} onChange={(v) => { setValue(v); props.onChange?.(v); }} />;
}

const input = () => screen.getByTestId('quantity-input') as HTMLInputElement;

describe('QuantityStepper', () => {
  it('increments repeatedly (bug #5: multiple updates in a row)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const plus = screen.getByRole('button', { name: 'Increase quantity' });
    await user.click(plus);
    await user.click(plus);
    await user.click(plus);
    expect(input().value).toBe('4');
    expect(onChange).toHaveBeenLastCalledWith(4);
  });

  it('accepts a typed quantity and commits on Enter', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.clear(input());
    await user.type(input(), '12{Enter}');
    expect(input().value).toBe('12');
  });

  it('clamps typed values to max and reverts invalid input on blur', async () => {
    const user = userEvent.setup();
    render(<Harness initial={5} max={20} />);
    await user.clear(input());
    await user.type(input(), '50');
    await user.tab();
    expect(input().value).toBe('20');

    await user.clear(input());
    await user.tab();
    expect(input().value).toBe('20');
  });

  it('strips non-digits while typing', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.clear(input());
    await user.type(input(), '3a-');
    expect(input().value).toBe('3');
  });

  it('disables − at min unless a below-min handler is given', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    unmount();

    const onBelow = vi.fn();
    render(<Harness onDecrementBelowMin={onBelow} />);
    await user.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onBelow).toHaveBeenCalledOnce();
    expect(input().value).toBe('1');
  });

  it('disables + at max', () => {
    render(<Harness initial={99} />);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('follows outside value changes', () => {
    const { rerender } = render(<QuantityStepper label="Qty" value={2} onChange={() => {}} />);
    rerender(<QuantityStepper label="Qty" value={7} onChange={() => {}} />);
    expect(input().value).toBe('7');
  });
});

describe('parseQuantity', () => {
  it.each([
    ['7', 7],
    [' 12 ', 12],
    ['0', 1],
    ['250', 99],
    ['', null],
    ['1.5', null],
    ['abc', null],
  ])('%j → %s', (text, expected) => expect(parseQuantity(text, 1, 99)).toBe(expected));
});
