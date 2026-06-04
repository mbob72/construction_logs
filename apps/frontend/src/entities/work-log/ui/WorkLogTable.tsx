import { ActionIcon, Badge, Button, Group, Stack, Text } from '@mantine/core';
import { memo, MouseEvent, PointerEvent, useMemo, useRef, useState } from 'react';
import { AgGridReact, CustomFilterProps, useGridFilter } from 'ag-grid-react';
import {
  AllCommunityModule,
  ColDef,
  DateFilterModel,
  FilterChangedEvent,
  GridState,
  ICellRendererParams,
  PostSortRowsParams,
  RowDoubleClickedEvent,
  SortChangedEvent,
} from 'ag-grid-community';
import { useDispatch } from 'react-redux';
import { setSelectedRowIds } from '../model/workLogSlice';
import { WorkLogEntry, WorkLogFilters, WorkLogSort } from '../model/types';
import { NumberIndicator } from '../../../shared/ui/NumberIndicator';
import { DeleteWorkLogButton } from '../../../features/delete-work-log-entry/ui/DeleteWorkLogButton';

const TWO_LINE_ROW_HEIGHT = 64;
const WORK_DATE_FIELD = 'workDate';
const centeredCellStyle = { alignItems: 'center', display: 'flex' };
const workLogTableModules = [AllCommunityModule];
const defaultColDef: ColDef = {
  cellStyle: centeredCellStyle,
  filter: false,
  flex: 1,
  minWidth: 120,
  resizable: true,
  sortable: false,
};
const weekDayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthNames = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

type WorkDateFilterModel = DateFilterModel & {
  filterType: 'date';
  type: 'equals' | 'inRange';
};

function QuantityCell({ data }: ICellRendererParams<WorkLogEntry>) {
  if (!data) return null;

  return (
    <Group gap={8} h="100%" justify="space-between" wrap="nowrap" w="100%">
      <NumberIndicator value={data.volume} />
      <Badge color="gray" radius="sm" size="sm" variant="light" style={{ justifySelf: 'end' }}>
        {data.unit}
      </Badge>
    </Group>
  );
}

function TwoLineCell({ value }: ICellRendererParams<WorkLogEntry>) {
  const text = value ? String(value) : '';

  return (
    <Group align="center" h="100%" w="100%">
      <Text
        size="sm"
        style={{
          display: '-webkit-box',
          lineHeight: 1.25,
          overflow: 'hidden',
          whiteSpace: 'normal',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: 2,
        }}
      >
        {text}
      </Text>
    </Group>
  );
}

function getAuditTimestamp(data?: WorkLogEntry) {
  if (!data) return '';
  return data.version > 1 ? data.updatedAt : data.createdAt;
}

function AuditTimestampCell({ data }: ICellRendererParams<WorkLogEntry>) {
  if (!data) return null;

  const isUpdated = data.version > 1;

  return (
    <Group gap={8} h="100%" wrap="nowrap">
      <Badge color={isUpdated ? 'blue' : 'gray'} radius="sm" size="sm" variant="light">
        {isUpdated ? 'О' : 'С'}
      </Badge>
      <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {getAuditTimestamp(data)}
      </Text>
    </Group>
  );
}

function EditWorkLogButton({
  entry,
  onEdit,
}: {
  entry: WorkLogEntry;
  onEdit: (entry: WorkLogEntry) => void;
}) {
  const openEditor = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onEdit(entry);
  };

  return (
    <ActionIcon
      aria-label="Редактировать запись"
      color="blue"
      onClick={openEditor}
      onDoubleClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onMouseDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      radius="md"
      size="md"
      variant="subtle"
    >
      <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
        <path
          d="M10.96 2.62a1.5 1.5 0 1 1 2.12 2.12l-6.7 6.7-2.88.75.75-2.88 6.7-6.7Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.35"
        />
        <path d="M9.5 4.08 11.62 6.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.35" />
      </svg>
    </ActionIcon>
  );
}

function getDateOnly(value?: string | null) {
  return value ? value.slice(0, 10) : undefined;
}

function getDateFilterBounds(model: WorkDateFilterModel | null | undefined): Pick<WorkLogFilters, 'dateFrom' | 'dateTo'> {
  if (!model) return {};

  if (model.type === 'inRange') {
    return { dateFrom: getDateOnly(model.dateFrom), dateTo: getDateOnly(model.dateTo) };
  }

  if (model.type === 'equals') {
    const date = getDateOnly(model.dateFrom);
    return { dateFrom: date, dateTo: date };
  }

  return {};
}

function getDateSort(sort: 'asc' | 'desc' | null | undefined): WorkLogSort {
  return sort === 'asc' ? 'workDate.asc' : 'workDate.desc';
}

function normalizeSort(sort?: WorkLogSort) {
  return sort ?? 'workDate.desc';
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDate(value?: string | null) {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function getDateModelValue(value?: string | null) {
  return value ? `${value.slice(0, 10)} 00:00:00` : null;
}

function getMonthDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDate = new Date(year, monthIndex, 1);
  const startOffset = (firstDate.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  return [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(year, monthIndex, index + 1)),
  ];
}

function getInitialGridState(filters: WorkLogFilters): GridState {
  const filterModel: Record<string, WorkDateFilterModel> = {};

  if (filters.dateFrom && filters.dateTo && filters.dateFrom === filters.dateTo) {
    filterModel[WORK_DATE_FIELD] = {
      dateFrom: getDateModelValue(filters.dateFrom),
      dateTo: null,
      filterType: 'date',
      type: 'equals',
    };
  } else if (filters.dateFrom || filters.dateTo) {
    filterModel[WORK_DATE_FIELD] = {
      dateFrom: getDateModelValue(filters.dateFrom),
      dateTo: getDateModelValue(filters.dateTo),
      filterType: 'date',
      type: 'inRange',
    };
  }

  return {
    filter: { filterModel },
    sort: {
      sortModel: [{ colId: WORK_DATE_FIELD, sort: filters.sort === 'workDate.asc' ? 'asc' : 'desc' }],
    },
  };
}

function isSameFilters(left: WorkLogFilters, right: WorkLogFilters) {
  return (
    left.dateFrom === right.dateFrom &&
    left.dateTo === right.dateTo &&
    normalizeSort(left.sort) === normalizeSort(right.sort)
  );
}

function keepLocalNewRowsOnTop(params: PostSortRowsParams<WorkLogEntry>) {
  params.nodes.sort((left, right) => {
    const leftIsLocalNew = left.data?.isLocalNew ? 1 : 0;
    const rightIsLocalNew = right.data?.isLocalNew ? 1 : 0;

    if (leftIsLocalNew !== rightIsLocalNew) {
      return rightIsLocalNew - leftIsLocalNew;
    }

    if (!leftIsLocalNew || !rightIsLocalNew) {
      return (left.data?.displayOrder ?? 0) - (right.data?.displayOrder ?? 0);
    }

    return (right.data?.localNewRank ?? 0) - (left.data?.localNewRank ?? 0);
  });
}

function WorkDateFilter({ model, onModelChange }: CustomFilterProps<WorkLogEntry, unknown, WorkDateFilterModel>) {
  const hidePopupRef = useRef<(() => void) | undefined>(undefined);
  const [mode, setMode] = useState<'equals' | 'inRange'>(model?.type ?? 'equals');
  const [draftDateFrom, setDraftDateFrom] = useState(() => getDateOnly(model?.dateFrom));
  const [draftDateTo, setDraftDateTo] = useState(() => getDateOnly(model?.dateTo));
  const visibleDate = parseDate(draftDateFrom) ?? new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(visibleDate.getFullYear(), visibleDate.getMonth(), 1));

  useGridFilter({
    afterGuiAttached: (params) => {
      hidePopupRef.current = params?.hidePopup;
    },
    doesFilterPass: ({ data }) => {
      if (!model || !data?.workDate) return true;

      if (model.type === 'equals') return data.workDate === getDateOnly(model.dateFrom);

      const date = data.workDate;
      const dateFrom = getDateOnly(model.dateFrom);
      const dateTo = getDateOnly(model.dateTo);

      return (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
    },
  });

  const setFilterMode = (nextMode: 'equals' | 'inRange') => {
    setMode(nextMode);
    if (nextMode === 'equals') setDraftDateTo(undefined);
  };

  const selectDate = (date: Date) => {
    const selectedDate = formatDate(date);

    if (mode === 'equals') {
      setDraftDateFrom(selectedDate);
      setDraftDateTo(undefined);
      return;
    }

    if (!draftDateFrom || draftDateTo) {
      setDraftDateFrom(selectedDate);
      setDraftDateTo(undefined);
      return;
    }

    const [dateFrom, dateTo] = selectedDate < draftDateFrom ? [selectedDate, draftDateFrom] : [draftDateFrom, selectedDate];
    setDraftDateFrom(dateFrom);
    setDraftDateTo(dateTo);
  };

  const applyFilter = () => {
    if (!draftDateFrom && !draftDateTo) {
      onModelChange(null);
      return;
    }

    onModelChange({
      dateFrom: getDateModelValue(draftDateFrom ?? draftDateTo),
      dateTo: mode === 'inRange' ? getDateModelValue(draftDateTo) : null,
      filterType: 'date',
      type: mode,
    });
  };

  const resetFilter = () => {
    setDraftDateFrom(undefined);
    setDraftDateTo(undefined);
    onModelChange(null);
  };

  const stopGridPopupEvent = (event: MouseEvent | PointerEvent) => {
    event.stopPropagation();
  };

  const days = getMonthDays(visibleMonth);

  return (
    <Stack
      className="ag-custom-component-popup"
      gap={8}
      onClick={stopGridPopupEvent}
      onMouseDown={stopGridPopupEvent}
      onPointerDown={stopGridPopupEvent}
      p={8}
      style={{ width: 260 }}
    >
      <Group gap={4} grow>
        <Button size="xs" variant={mode === 'equals' ? 'filled' : 'light'} onClick={() => setFilterMode('equals')}>
          Дата
        </Button>
        <Button size="xs" variant={mode === 'inRange' ? 'filled' : 'light'} onClick={() => setFilterMode('inRange')}>
          Период
        </Button>
      </Group>

      <Group justify="space-between" wrap="nowrap">
        <Button
          aria-label="Предыдущий месяц"
          size="compact-xs"
          variant="subtle"
          onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
        >
          ←
        </Button>
        <Text fw={600} size="sm">
          {monthNames[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
        </Text>
        <Button
          aria-label="Следующий месяц"
          size="compact-xs"
          variant="subtle"
          onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
        >
          →
        </Button>
      </Group>

      <div style={{ display: 'grid', gap: 4, gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {weekDayNames.map((dayName) => (
          <Text c="dimmed" key={dayName} size="xs" ta="center">
            {dayName}
          </Text>
        ))}
        {days.map((date, index) => {
          const dateValue = date ? formatDate(date) : '';
          const isSelected = dateValue && (dateValue === draftDateFrom || dateValue === draftDateTo);
          const isInRange = dateValue && draftDateFrom && draftDateTo && dateValue > draftDateFrom && dateValue < draftDateTo;

          return date ? (
            <Button
              color={isSelected ? 'blue' : undefined}
              key={dateValue}
              size="compact-xs"
              variant={isSelected ? 'filled' : isInRange ? 'light' : 'subtle'}
              onClick={() => selectDate(date)}
            >
              {date.getDate()}
            </Button>
          ) : (
            <div key={`empty-${index}`} />
          );
        })}
      </div>

      <Group justify="space-between">
        <Button size="xs" variant="subtle" onClick={resetFilter}>
          Сбросить
        </Button>
        <Text c="dimmed" size="xs">
          {mode === 'equals' ? draftDateFrom : [draftDateFrom, draftDateTo].filter(Boolean).join(' - ')}
        </Text>
        <Button size="xs" onClick={applyFilter}>
          Применить
        </Button>
        <Button size="xs" variant="light" onClick={() => hidePopupRef.current?.()}>
          Закрыть
        </Button>
      </Group>
    </Stack>
  );
}

type WorkLogTableProps = {
  filters: WorkLogFilters;
  items: WorkLogEntry[];
  onFiltersChange: (filters: WorkLogFilters) => void;
  onEditEntry: (entry: WorkLogEntry) => void;
  onDeleteEntry: (entry: WorkLogEntry) => void;
};

export const WorkLogTable = memo(function WorkLogTable({
  filters,
  items,
  onDeleteEntry,
  onFiltersChange,
  onEditEntry,
}: WorkLogTableProps) {
  const dispatch = useDispatch();
  const initialGridState = useMemo(() => getInitialGridState(filters), [filters]);
  const cols: ColDef[] = useMemo(() => [
    {
      cellRenderer: ({ data }: ICellRendererParams<WorkLogEntry>) =>
        data ? (
          <Stack align="center" gap={2} justify="center" py={4}>
            {data.isLocalNew ? (
              <Badge color="green" radius="sm" size="xs" variant="filled">
                Новая
              </Badge>
            ) : null}
            <Group gap={2} justify="center" wrap="nowrap">
              <EditWorkLogButton entry={data} onEdit={onEditEntry} />
              <DeleteWorkLogButton entry={data} onDeleted={onDeleteEntry} />
            </Group>
          </Stack>
        ) : null,
      field: 'id',
      filter: false,
      flex: 0,
      headerName: '',
      lockPosition: true,
      maxWidth: 96,
      minWidth: 96,
      pinnable: false,
      resizable: false,
      sortable: false,
      suppressHeaderMenuButton: true,
    },
    {
      headerName: 'Дата',
      field: WORK_DATE_FIELD,
      filter: WorkDateFilter,
      flex: 0.55,
      minWidth: 100,
      maxWidth: 100,
      sort: filters.sort === 'workDate.asc' ? 'asc' : 'desc',
      sortable: true,
      sortingOrder: ['desc', 'asc'],
    },
    { headerName: 'Тип работ', valueGetter: (p) => p.data?.workType?.name ?? '', cellRenderer: TwoLineCell, flex: 1.5, minWidth: 250 },
    { headerName: 'Количество', headerClass: 'work-log-center-header', field: 'volume', cellRenderer: QuantityCell, flex: 0.5, minWidth: 170 },
    { headerName: 'Исполнитель', field: 'executorFullName', cellRenderer: TwoLineCell, flex: 0.9, minWidth: 140 },
    { headerName: 'Примечания', field: 'notes', cellRenderer: TwoLineCell, minWidth: 150 },
    {
      headerName: 'Создано/обновлено',
      valueGetter: (p) => getAuditTimestamp(p.data),
      cellRenderer: AuditTimestampCell,
      flex: 1.25,
      minWidth: 280,
    },
  ], [filters.sort, onDeleteEntry, onEditEntry]);

  const emitServerFilters = (event: FilterChangedEvent<WorkLogEntry> | SortChangedEvent<WorkLogEntry>) => {
    const dateFilterModel = event.api.getFilterModel()[WORK_DATE_FIELD] as WorkDateFilterModel | null | undefined;
    const sortState = event.api.getColumnState().find((column) => column.colId === WORK_DATE_FIELD)?.sort;
    const nextFilters: WorkLogFilters = {
      ...getDateFilterBounds(dateFilterModel),
      sort: getDateSort(sortState),
    };

    if (!isSameFilters(filters, nextFilters)) {
      onFiltersChange(nextFilters);
    }
  };

  const editRow = (event: RowDoubleClickedEvent<WorkLogEntry>) => {
    if (event.data) {
      onEditEntry(event.data);
    }
  };

  return (
    <div style={{ height: 'clamp(360px, calc(100dvh - 220px), 720px)', position: 'relative', width: '100%' }}>
      <div className="ag-theme-quartz work-log-table-grid" style={{ height: '100%', width: '100%' }}>
        <AgGridReact
          modules={workLogTableModules}
          rowData={items}
          columnDefs={cols}
          defaultColDef={defaultColDef}
          getRowId={(p) => p.data.id}
          initialState={initialGridState}
          overlayNoRowsTemplate="Записей пока нет"
          postSortRows={keepLocalNewRowsOnTop}
          rowHeight={TWO_LINE_ROW_HEIGHT}
          rowSelection="multiple"
          onFilterChanged={emitServerFilters}
          onRowDoubleClicked={editRow}
          onSelectionChanged={(e) => dispatch(setSelectedRowIds(e.api.getSelectedRows().map((r) => r.id)))}
          onSortChanged={emitServerFilters}
        />
      </div>
      <div
        aria-hidden="true"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, var(--mantine-color-body) 100%)',
          bottom: 0,
          height: 40,
          left: 0,
          pointerEvents: 'none',
          position: 'absolute',
          right: 0,
          zIndex: 1,
        }}
      />
    </div>
  );
});
