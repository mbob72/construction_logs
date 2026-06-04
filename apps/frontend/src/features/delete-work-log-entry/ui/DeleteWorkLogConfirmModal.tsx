import { Button, Group, Modal, Text } from '@mantine/core';
import { WorkLogEntry } from '../../../entities/work-log/model/types';

function getEntryLabel(entry: WorkLogEntry) {
  return `${entry.workDate} • ${entry.workType.name}`;
}

export function DeleteWorkLogConfirmModal({
  entry,
  loading,
  opened,
  onClose,
  onConfirm,
}: {
  entry: WorkLogEntry;
  loading?: boolean;
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal opened={opened} onClose={onClose} title="Удалить запись">
      <Text>Запись «{getEntryLabel(entry)}» будет удалена без возможности восстановления. Продолжить?</Text>
      <Group justify="flex-end" mt="md">
        <Button variant="default" onClick={onClose}>
          Отмена
        </Button>
        <Button color="red" loading={loading} onClick={onConfirm}>
          Удалить
        </Button>
      </Group>
    </Modal>
  );
}
