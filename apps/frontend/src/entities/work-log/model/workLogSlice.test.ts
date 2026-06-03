import { describe, expect, it } from 'vitest';
import { resetWorkLogState, setFilters, setPage, setPageSize, workLogReducer } from './workLogSlice';

describe('workLogSlice', () => {
  it('change page', () => {
    const state = workLogReducer(undefined, setPage(3));
    expect(state.page).toBe(3);
  });

  it('change page size resets to first page', () => {
    const withPage = workLogReducer(undefined, setPage(4));
    const state = workLogReducer(withPage, setPageSize(20));
    expect(state.page).toBe(1);
  });

  it('change date query resets to first page', () => {
    const withPage = workLogReducer(undefined, setPage(4));
    const state = workLogReducer(withPage, setFilters({ dateFrom: '2026-06-03', dateTo: '2026-06-03', sort: 'workDate.asc' }));
    expect(state.page).toBe(1);
    expect(state.filters).toEqual({ dateFrom: '2026-06-03', dateTo: '2026-06-03', sort: 'workDate.asc' });
  });

  it('reset state', () => {
    const withPage = workLogReducer(undefined, setPage(2));
    const reset = workLogReducer(withPage, resetWorkLogState());
    expect(reset.page).toBe(1);
  });
});
