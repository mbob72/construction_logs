import { Stack } from '@mantine/core';
import { useDispatch, useSelector } from 'react-redux';
import { AppProviders } from './providers/AppProviders';
import { PageLayout } from '../shared/ui/PageLayout';
import { UserSelector } from '../entities/user/ui/UserSelector';
import { WorkLogPage } from '../pages/work-log-page/ui/WorkLogPage';
import { RootState } from './store/rootReducer';
import { resetWorkLogState } from '../entities/work-log/model/workLogSlice';
import { useEffect } from 'react';
import { setUsers } from '../entities/user/model/userSlice';
import { useDemoUsersListQuery } from '../shared/api/appApi';

function AppContent() {
  const selectedUserId = useSelector((s: RootState) => s.user.selectedUserId);
  const dispatch = useDispatch();
  const demoUsersQuery = useDemoUsersListQuery();

  useEffect(() => {
    dispatch(resetWorkLogState());
  }, [selectedUserId, dispatch]);

  useEffect(() => {
    if (demoUsersQuery.data) {
      dispatch(setUsers(demoUsersQuery.data.map((u) => ({ id: u.id, name: u.fullName, role: u.role }))));
    }
    if (demoUsersQuery.isError) {
      dispatch(setUsers([]));
    }
  }, [demoUsersQuery.data, demoUsersQuery.isError, dispatch]);

  return (
    <PageLayout headerRight={<UserSelector />}>
      <Stack>
        <WorkLogPage />
      </Stack>
    </PageLayout>
  );
}

export function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
