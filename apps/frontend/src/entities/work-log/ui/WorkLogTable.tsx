import { useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule, ColDef } from 'ag-grid-community';
import { useDispatch } from 'react-redux';
import { setSelectedRowIds } from '../model/workLogSlice';
import { WorkLogEntry } from '../model/types';

export function WorkLogTable({ items }: { items: WorkLogEntry[] }) {
  const dispatch = useDispatch();
  const cols: ColDef[] = useMemo(() => [
    { headerName: 'Date', field: 'workDate' },
    { headerName: 'Work Type', valueGetter: (p) => p.data?.workType?.name ?? '' },
    { headerName: 'Volume', field: 'volume' },
    { headerName: 'Unit', field: 'unit' },
    { headerName: 'Executor', field: 'executorFullName' },
    { headerName: 'Notes', field: 'notes' },
    { headerName: 'Created', field: 'createdAt' },
    { headerName: 'Updated', field: 'updatedAt' },
  ], []);

  return (
    <div className="ag-theme-quartz" style={{ height: 460, width: '100%', border: '1px solid #d9dee7', borderRadius: 8, overflow: 'hidden' }}>
      <AgGridReact
        modules={[AllCommunityModule]}
        rowData={items}
        columnDefs={cols}
        defaultColDef={{ resizable: true, sortable: true, flex: 1, minWidth: 120 }}
        getRowId={(p) => p.data.id}
        rowSelection="multiple"
        onSelectionChanged={(e) => dispatch(setSelectedRowIds(e.api.getSelectedRows().map((r) => r.id)))}
      />
    </div>
  );
}
