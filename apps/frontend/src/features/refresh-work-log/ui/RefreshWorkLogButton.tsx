import { Button } from '@mantine/core';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { resetToFirstPage } from '../../../entities/work-log/model/workLogSlice';
import { RefreshConfirmModal } from './RefreshConfirmModal';

export function RefreshWorkLogButton({ isDirty, onRefresh }: { isDirty: boolean; onRefresh: () => void }) {
  const [opened, setOpened] = useState(false);
  const dispatch = useDispatch();

  const refresh = () => {
    if (isDirty) {
      setOpened(true);
      return;
    }

    onRefresh();
  };

  return (
    <>
      <Button color={isDirty ? 'orange' : undefined} variant={isDirty ? 'filled' : 'default'} onClick={refresh}>
        Обновить список
      </Button>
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
