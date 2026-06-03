import { describe, expect, it } from 'vitest';
import { resetWorkLogState, setPage, setPageSize, workLogReducer } from './workLogSlice';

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

  it('reset state', () => {
    const withPage = workLogReducer(undefined, setPage(2));
    const reset = workLogReducer(withPage, resetWorkLogState());
    expect(reset.page).toBe(1);
  });
});
