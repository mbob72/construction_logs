import { fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithStore } from '../../tests/test-utils';
import { CalendarDateInput, getTodayDateString } from './CalendarDateInput';

describe('CalendarDateInput', () => {
  it('formats local date as ISO date string', () => {
    expect(getTodayDateString(new Date(2026, 5, 3))).toBe('2026-06-03');
  });

  it('renders native date input', () => {
    const { getByLabelText } = renderWithStore(
      <CalendarDateInput label="Дата" value="2026-06-03" onChange={vi.fn()} />,
    );

    const input = getByLabelText('Дата') as HTMLInputElement;

    expect(input.type).toBe('date');
    expect(input.max).toBe(getTodayDateString());
    expect(input).toHaveValue('2026-06-03');
  });

  it('returns selected date value', () => {
    const onChange = vi.fn();
    const { getByLabelText } = renderWithStore(<CalendarDateInput label="Дата" value="" onChange={onChange} />);

    fireEvent.change(getByLabelText('Дата'), { target: { value: '2026-06-03' } });

    expect(onChange).toHaveBeenCalledWith('2026-06-03');
  });

  it('ignores dates after max value', () => {
    const onChange = vi.fn();
    const { getByLabelText } = renderWithStore(
      <CalendarDateInput label="Дата" max="2026-06-03" value="" onChange={onChange} />,
    );

    fireEvent.change(getByLabelText('Дата'), { target: { value: '2026-06-04' } });

    expect(onChange).not.toHaveBeenCalled();
  });
});
