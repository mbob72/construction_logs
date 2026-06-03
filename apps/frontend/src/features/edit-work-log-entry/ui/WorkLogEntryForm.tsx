import { Button, Modal, Stack, TextInput } from '@mantine/core';
import { useState } from 'react';
import { WorkTypeSelect } from '../../../entities/work-type/ui/WorkTypeSelect';
import { notifications } from '@mantine/notifications';
import { useWorkLogsCreateMutation, useWorkTypesCreateMutation } from '../../../shared/api/appApi';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Request failed';
}

export function WorkLogEntryForm({
  opened,
  onClose,
  onSaved,
  onWorkTypeCreated,
}: {
  opened: boolean;
  onClose: () => void;
  onSaved: () => void;
  onWorkTypeCreated: () => void;
}) {
  const [createWorkLog, createWorkLogState] = useWorkLogsCreateMutation();
  const [createWorkType] = useWorkTypesCreateMutation();
  const [workDate, setWorkDate] = useState('');
  const [workTypeId, setWorkTypeId] = useState<string | null>(null);
  const [volume, setVolume] = useState('1');
  const [executorFullName, setExecutorFullName] = useState('');
  const [notes, setNotes] = useState('');
  const [unit, setUnit] = useState('pcs');

  const save = async () => {
    if (!workTypeId) {
      notifications.show({ color: 'red', message: 'Select work type' });
      return;
    }
    if (!workDate.trim()) {
      notifications.show({ color: 'red', message: 'Fill work date in YYYY-MM-DD format' });
      return;
    }
    if (!executorFullName.trim()) {
      notifications.show({ color: 'red', message: 'Fill executor full name' });
      return;
    }
    try {
      await createWorkLog({ workDate: workDate.trim(), workTypeId, volume, unit, executorFullName: executorFullName.trim(), notes: notes || null }).unwrap();
      onSaved();
      notifications.show({ color: 'green', message: 'Work log entry created' });
      onClose();
    } catch (e) {
      notifications.show({ color: 'red', message: getErrorMessage(e) || 'Failed to create work log entry' });
    }
  };

  const createType = async (name: string) => {
    try {
      const wt = await createWorkType({ name: name.trim(), defaultUnit: 'pcs' }).unwrap();
      setWorkTypeId(wt.id);
      onWorkTypeCreated();
      notifications.show({ color: 'green', message: 'Work type added' });
    } catch (e) {
      notifications.show({ color: 'red', message: getErrorMessage(e) || 'Failed to add work type' });
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Create work log entry">
      <Stack>
        <TextInput label="Date" placeholder="YYYY-MM-DD" value={workDate} onChange={(e) => setWorkDate(e.currentTarget.value)} />
        <WorkTypeSelect value={workTypeId} onChange={setWorkTypeId} onCreate={createType} />
        <TextInput label="Volume" value={volume} onChange={(e) => setVolume(e.currentTarget.value)} />
        <TextInput label="Unit" value={unit} onChange={(e) => setUnit(e.currentTarget.value)} />
        <TextInput label="Executor" value={executorFullName} onChange={(e) => setExecutorFullName(e.currentTarget.value)} />
        <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.currentTarget.value)} />
        <Button onClick={save} loading={createWorkLogState.isLoading}>Save</Button>
      </Stack>
    </Modal>
  );
}
