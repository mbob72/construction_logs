import { Alert, Button, Group, Loader, Pagination, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../../app/store/rootReducer';
import { setFilters, setPage } from '../../../entities/work-log/model/workLogSlice';
import { WorkLogEntry, WorkLogFilters } from '../../../entities/work-log/model/types';
import { WorkLogTable } from '../../../entities/work-log/ui/WorkLogTable';
import { RefreshWorkLogButton } from '../../../features/refresh-work-log/ui/RefreshWorkLogButton';
import { WorkLogEntryForm } from '../../../features/edit-work-log-entry/ui/WorkLogEntryForm';
import { useWorkLogsListQuery, useWorkLogsStatusQuery, useWorkTypesListQuery } from '../../../shared/api/appApi';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ошибка запроса';
}

const WorkLogRefreshControl = memo(function WorkLogRefreshControl({
  onRefresh,
  revision,
  selectedUserId,
}: {
  onRefresh: () => void;
  revision?: string;
  selectedUserId: string;
}) {
  const statusQuery = useWorkLogsStatusQuery(
    { knownRevision: revision ?? '0' },
    {
      pollingInterval: 7000,
      skip: !selectedUserId || !revision,
      selectFromResult: ({ data }) => ({ isDirty: data?.dirty ?? false }),
    },
  );

  return <RefreshWorkLogButton isDirty={statusQuery.isDirty} onRefresh={onRefresh} />;
});

export function WorkLogPage() {
  const dispatch = useDispatch();
  const selectedUserId = useSelector((s: RootState) => s.user.selectedUserId);
  const state = useSelector((s: RootState) => s.workLog);
  const [formOpened, setFormOpened] = useState(false);
  const [editingEntry, setEditingEntry] = useState<WorkLogEntry | null>(null);
  const [localNewEntries, setLocalNewEntries] = useState<WorkLogEntry[]>([]);
  const [localNewCounter, setLocalNewCounter] = useState(0);
  const listInput = useMemo(
    () => ({ page: state.page, pageSize: state.pageSize, ...state.filters }),
    [state.filters, state.page, state.pageSize],
  );
  const workLogsQuery = useWorkLogsListQuery(listInput, {
    skip: !selectedUserId,
    refetchOnMountOrArgChange: true,
  });
  const workTypesQuery = useWorkTypesListQuery(undefined, {
    skip: !selectedUserId,
    refetchOnMountOrArgChange: true,
  });
  const refetchWorkLogs = workLogsQuery.refetch;
  const refetchWorkTypes = workTypesQuery.refetch;

  const reload = useCallback(() => {
    if (!selectedUserId) return;
    setLocalNewEntries([]);
    setLocalNewCounter(0);
    void refetchWorkLogs();
    void refetchWorkTypes();
  }, [refetchWorkLogs, refetchWorkTypes, selectedUserId]);

  useEffect(() => {
    setLocalNewEntries([]);
    setLocalNewCounter(0);
  }, [selectedUserId]);

  const changeFilters = useCallback((filters: WorkLogFilters) => {
    dispatch(setFilters(filters));
  }, [dispatch]);

  const openCreateForm = () => {
    setEditingEntry(null);
    setFormOpened(true);
  };

  const openEditForm = useCallback((entry: WorkLogEntry) => {
    setEditingEntry(entry);
    setFormOpened(true);
  }, []);

  const closeForm = useCallback(() => {
    setFormOpened(false);
    setEditingEntry(null);
  }, []);

  const serverItems = workLogsQuery.data?.items ?? [];
  const orderedServerItems = useMemo(
    () => serverItems.map((item, index) => ({ ...item, displayOrder: index })),
    [serverItems],
  );
  const workLogItems = useMemo(() => {
    if (localNewEntries.length === 0) return orderedServerItems;

    const serverIds = new Set(localNewEntries.map((item) => item.id));
    return [...localNewEntries, ...orderedServerItems.filter((item) => !serverIds.has(item.id))];
  }, [localNewEntries, orderedServerItems]);
  const total = workLogsQuery.data?.total ?? 0;
  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / state.pageSize)), [total, state.pageSize]);
  const error = workLogsQuery.error ?? workTypesQuery.error;

  const handleEntryDeleted = useCallback((entry: WorkLogEntry) => {
    notifications.show({ color: 'green', message: 'Запись журнала удалена' });
    setLocalNewEntries((current) => current.filter((item) => item.id !== entry.id));

    if (editingEntry?.id === entry.id) {
      closeForm();
    }

    if (workLogItems.length === 1 && state.page > 1) {
      dispatch(setPage(state.page - 1));
      return;
    }

    void refetchWorkLogs();
  }, [closeForm, dispatch, editingEntry?.id, refetchWorkLogs, state.page, workLogItems.length]);

  if (!selectedUserId) return <Alert title="Пользователь обязателен">Выберите пользователя, чтобы начать работу.</Alert>;
  if (workLogsQuery.isLoading && !workLogsQuery.data) return <Loader />;

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <WorkLogRefreshControl
          revision={workLogsQuery.data?.revision}
          selectedUserId={selectedUserId}
          onRefresh={reload}
        />
        <Button onClick={openCreateForm}>Новая запись</Button>
      </Group>
      {error ? <Alert color="red">{getErrorMessage(error)}</Alert> : null}
      <WorkLogTable
        filters={state.filters}
        items={workLogItems}
        onDeleteEntry={handleEntryDeleted}
        onFiltersChange={changeFilters}
        onEditEntry={openEditForm}
      />
      <Group justify="center" style={{ marginTop: -12, position: 'relative', zIndex: 2 }}>
        <Pagination total={pageCount} value={state.page} onChange={(p) => dispatch(setPage(p))} />
      </Group>
      <WorkLogEntryForm
        opened={formOpened}
        entry={editingEntry}
        onClose={closeForm}
        onSaved={({ mode, entry }) => {
          if (mode === 'create') {
            setLocalNewCounter((current) => {
              const nextRank = current + 1;
              setLocalNewEntries((items) => [
                { ...entry, isLocalNew: true, localNewRank: nextRank },
                ...items.filter((item) => item.id !== entry.id),
              ]);
              return nextRank;
            });
          } else {
            setLocalNewEntries((current) =>
              current.map((item) =>
                item.id === entry.id
                  ? { ...entry, isLocalNew: item.isLocalNew, localNewRank: item.localNewRank }
                  : item,
              ),
            );
            void workLogsQuery.refetch();
          }
        }}
        onWorkTypeCreated={() => {
          void workTypesQuery.refetch();
        }}
      />
    </Stack>
  );
}
