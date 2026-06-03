import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { WorkLogFilters, WorkLogState } from './types';

const initialState: WorkLogState = {
  page: 1,
  pageSize: 10,
  selectedRowIds: [],
  filters: {},
};

const slice = createSlice({
  name: 'workLog',
  initialState,
  reducers: {
    setPage(state, action: PayloadAction<number>) { state.page = action.payload; },
    setPageSize(state, action: PayloadAction<number>) { state.pageSize = action.payload; state.page = 1; },
    setFilters(state, action: PayloadAction<WorkLogFilters>) { state.filters = action.payload; state.page = 1; },
    setSelectedRowIds(state, action: PayloadAction<string[]>) { state.selectedRowIds = action.payload; },
    resetWorkLogState() { return initialState; },
    resetToFirstPage(state) { state.page = 1; state.selectedRowIds = []; },
  },
});

export const { setPage, setPageSize, setFilters, setSelectedRowIds, resetWorkLogState, resetToFirstPage } = slice.actions;
export const workLogReducer = slice.reducer;
