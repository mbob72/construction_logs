import { ActionIcon } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { MouseEvent, useState } from 'react';
import { WorkLogEntry } from '../../../entities/work-log/model/types';
import { useWorkLogsDeleteMutation } from '../../../shared/api/appApi';
import { DeleteWorkLogConfirmModal } from './DeleteWorkLogConfirmModal';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ошибка запроса';
}

export function DeleteWorkLogButton({
  entry,
  onDeleted,
}: {
  entry: WorkLogEntry;
  onDeleted: (entry: WorkLogEntry) => void;
}) {
  const [opened, setOpened] = useState(false);
  const [deleteWorkLog, deleteWorkLogState] = useWorkLogsDeleteMutation();

  const stopEvent = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const openModal = (event: MouseEvent<HTMLButtonElement>) => {
    stopEvent(event);
    setOpened(true);
  };

  const closeModal = () => {
    if (deleteWorkLogState.isLoading) return;
    setOpened(false);
  };

  const confirmDelete = async () => {
    try {
      await deleteWorkLog({ id: entry.id }).unwrap();
      setOpened(false);
      onDeleted(entry);
    } catch (error) {
      notifications.show({
        color: 'red',
        message: getErrorMessage(error) || 'Не удалось удалить запись журнала',
      });
    }
  };

  return (
    <>
      <ActionIcon
        aria-label="Удалить запись"
        color="red"
        onClick={openModal}
        onDoubleClick={stopEvent}
        onMouseDown={stopEvent}
        radius="md"
        size="md"
        variant="subtle"
      >
        <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
          <path
            d="M6 2.75h4m-5.25 2h6.5m-5.5 2.25v4.25m2-4.25v4.25m2-8.25-.22 8.02a1 1 0 0 1-1 .98H7.42a1 1 0 0 1-1-.98L6.2 3"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.35"
          />
        </svg>
      </ActionIcon>
      <DeleteWorkLogConfirmModal
        entry={entry}
        loading={deleteWorkLogState.isLoading}
        opened={opened}
        onClose={closeModal}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </>
  );
}
