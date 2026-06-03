export type WorkLogEntry = {
  id: string;
  workDate: string;
  workType: { id: string; name: string };
  volume: string;
  unit: string;
  executorFullName: string;
  notes: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type WorkLogSort = 'workDate.asc' | 'workDate.desc';

export type WorkLogFilters = { dateFrom?: string; dateTo?: string; sort?: WorkLogSort };

export type WorkLogState = {
  page: number;
  pageSize: number;
  selectedRowIds: string[];
  filters: WorkLogFilters;
};
