import { Button } from '@mantine/core';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { resetToFirstPage } from '../../../entities/work-log/model/workLogSlice';
import { RefreshConfirmModal } from './RefreshConfirmModal';

export function RefreshWorkLogButton({ isDirty, onRefresh }: { isDirty: boolean; onRefresh: () => void }) {
  const [opened, setOpened] = useState(false);
  const dispatch = useDispatch();
  if (!isDirty) return null;

  return (
    <>
      <Button color="orange" onClick={() => setOpened(true)}>Refresh list</Button>
      <RefreshConfirmModal
        opened={opened}
        onClose={() => setOpened(false)}
        onConfirm={() => {
          dispatch(resetToFirstPage());
          onRefresh();
          setOpened(false);
        }}
      />
    </>
  );
}
