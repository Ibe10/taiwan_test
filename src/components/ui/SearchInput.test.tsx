import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SearchInput } from './SearchInput';

function Harness({ onSearch }: { onSearch: (q: string) => void }) {
  const [value, setValue] = useState('');
  return <SearchInput value={value} onChange={setValue} onSearch={onSearch} delayMs={250} />;
}

describe('SearchInput', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('debounces: only the final, trimmed text is searched', () => {
    const onSearch = vi.fn();
    render(<Harness onSearch={onSearch} />);
    onSearch.mockClear();
    const box = screen.getByRole('searchbox', { name: 'Search products' });
    for (const text of ['m', 'mo', 'mou', 'mouse ']) {
      fireEvent.change(box, { target: { value: text } });
      act(() => vi.advanceTimersByTime(100));
    }
    expect(onSearch).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(250));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('mouse');
  });

  it('clear button empties the box and searches immediately', () => {
    const onSearch = vi.fn();
    render(<Harness onSearch={onSearch} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'watch' } });
    act(() => vi.advanceTimersByTime(250));
    onSearch.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onSearch).toHaveBeenCalledWith('');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});
