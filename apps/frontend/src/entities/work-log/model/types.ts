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

export type WorkLogFilters = { dateFrom?: string; dateTo?: string; workTypeId?: string };

export type WorkLogState = {
  page: number;
  pageSize: number;
  selectedRowIds: string[];
  filters: WorkLogFilters;
};
