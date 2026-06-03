import { Button, Group, Modal, Text } from '@mantine/core';

export function RefreshConfirmModal({ opened, onClose, onConfirm }: { opened: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal opened={opened} onClose={onClose} title="Подтвердите обновление">
      <Text>Список изменился. Обновление сбросит страницу, выбранные строки и временное состояние таблицы. Продолжить?</Text>
      <Group justify="flex-end" mt="md">
        <Button variant="default" onClick={onClose}>Отмена</Button>
        <Button onClick={onConfirm}>Обновить</Button>
      </Group>
    </Modal>
  );
}
