import { Badge, Group, Text } from '@mantine/core';
import { useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule, ColDef, ICellRendererParams } from 'ag-grid-community';
import { useDispatch } from 'react-redux';
import { setSelectedRowIds } from '../model/workLogSlice';
import { WorkLogEntry } from '../model/types';
import { NumberIndicator } from '../../../shared/ui/NumberIndicator';

const TWO_LINE_ROW_HEIGHT = 64;
const centeredCellStyle = { alignItems: 'center', display: 'flex' };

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
        {isUpdated ? 'Обновлено' : 'Создано'}
      </Badge>
      <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {getAuditTimestamp(data)}
      </Text>
    </Group>
  );
}

export function WorkLogTable({ items }: { items: WorkLogEntry[] }) {
  const dispatch = useDispatch();
  const cols: ColDef[] = useMemo(() => [
    { headerName: 'Дата', field: 'workDate', flex: 0.7, minWidth: 105 },
    { headerName: 'Тип работ', valueGetter: (p) => p.data?.workType?.name ?? '', cellRenderer: TwoLineCell, flex: 1.5, minWidth: 220 },
    { headerName: 'Количество', field: 'volume', cellRenderer: QuantityCell, flex: 0.7, minWidth: 180 },
    { headerName: 'Исполнитель', field: 'executorFullName' },
    { headerName: 'Примечания', field: 'notes', cellRenderer: TwoLineCell },
    {
      headerName: 'Создано/обновлено',
      valueGetter: (p) => getAuditTimestamp(p.data),
      cellRenderer: AuditTimestampCell,
      minWidth: 230,
    },
  ], []);

  return (
    <div style={{ height: 'clamp(360px, calc(100dvh - 220px), 720px)', position: 'relative', width: '100%' }}>
      <div className="ag-theme-quartz work-log-table-grid" style={{ height: '100%', width: '100%' }}>
        <AgGridReact
          modules={[AllCommunityModule]}
          rowData={items}
          columnDefs={cols}
          defaultColDef={{ cellStyle: centeredCellStyle, resizable: true, sortable: true, flex: 1, minWidth: 120 }}
          getRowId={(p) => p.data.id}
          rowHeight={TWO_LINE_ROW_HEIGHT}
          rowSelection="multiple"
          onSelectionChanged={(e) => dispatch(setSelectedRowIds(e.api.getSelectedRows().map((r) => r.id)))}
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
}
