import { Alert, Button, Group, Loader, Pagination, Stack, Text } from '@mantine/core';
import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../../app/store/rootReducer';
import { resetToFirstPage, setPage } from '../../../entities/work-log/model/workLogSlice';
import { WorkLogTable } from '../../../entities/work-log/ui/WorkLogTable';
import { RefreshWorkLogButton } from '../../../features/refresh-work-log/ui/RefreshWorkLogButton';
import { WorkLogEntryForm } from '../../../features/edit-work-log-entry/ui/WorkLogEntryForm';
import { useWorkLogsListQuery, useWorkLogsStatusQuery, useWorkTypesListQuery } from '../../../shared/api/appApi';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Request failed';
}

export function WorkLogPage() {
  const dispatch = useDispatch();
  const selectedUserId = useSelector((s: RootState) => s.user.selectedUserId);
  const state = useSelector((s: RootState) => s.workLog);
  const [formOpened, setFormOpened] = useState(false);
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
  const statusQuery = useWorkLogsStatusQuery(
    { knownRevision: workLogsQuery.data?.revision ?? '0' },
    { skip: !selectedUserId || !workLogsQuery.data?.revision, pollingInterval: 7000 },
  );

  const reload = () => {
    if (!selectedUserId) return;
    void workLogsQuery.refetch();
    void workTypesQuery.refetch();
  };

  const workLogItems = workLogsQuery.data?.items ?? [];
  const total = workLogsQuery.data?.total ?? 0;
  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / state.pageSize)), [total, state.pageSize]);
  const error = workLogsQuery.error ?? workTypesQuery.error ?? statusQuery.error;
  const isDirty = statusQuery.data?.dirty ?? false;

  if (!selectedUserId) return <Alert title="User required">Select user to start working.</Alert>;
  if (workLogsQuery.isLoading) return <Loader />;

  return (
    <Stack>
      <Group justify="space-between">
        <Group>
          <RefreshWorkLogButton isDirty={isDirty} onRefresh={reload} />
          <Button variant="default" onClick={reload}>Refresh now</Button>
        </Group>
        <Button onClick={() => setFormOpened(true)}>New entry</Button>
      </Group>
      {error ? <Alert color="red">{getErrorMessage(error)}</Alert> : null}
      {workLogItems.length === 0 ? <Text>No entries yet</Text> : <WorkLogTable items={workLogItems} />}
      <Pagination total={pageCount} value={state.page} onChange={(p) => dispatch(setPage(p))} />
      <WorkLogEntryForm
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        onSaved={() => {
          dispatch(resetToFirstPage());
          void workLogsQuery.refetch();
        }}
        onWorkTypeCreated={() => {
          void workTypesQuery.refetch();
        }}
      />
    </Stack>
  );
}
