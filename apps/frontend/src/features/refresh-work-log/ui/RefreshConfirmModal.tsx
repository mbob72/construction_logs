import { Button, Group, Modal, Text } from '@mantine/core';

export function RefreshConfirmModal({ opened, onClose, onConfirm }: { opened: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal opened={opened} onClose={onClose} title="Confirm refresh">
      <Text>List changed. Refresh will reset page, row selection and temporary table state. Continue?</Text>
      <Group justify="flex-end" mt="md">
        <Button variant="default" onClick={onClose}>Cancel</Button>
        <Button onClick={onConfirm}>Refresh</Button>
      </Group>
    </Modal>
  );
}
