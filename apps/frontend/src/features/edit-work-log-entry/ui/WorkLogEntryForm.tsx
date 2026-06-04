import { Alert, Autocomplete, Box, Button, Group, Modal, Stack, Table, Text, TextInput, Textarea } from '@mantine/core';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { WorkLogEntry } from '../../../entities/work-log/model/types';
import { WorkTypeSelect } from '../../../entities/work-type/ui/WorkTypeSelect';
import { notifications } from '@mantine/notifications';
import {
  useWorkLogsCreateMutation,
  useWorkLogsUpdateMutation,
  useWorkTypesCreateMutation,
  useWorkTypesListQuery,
} from '../../../shared/api/appApi';
import { CalendarDateInput, getTodayDateString } from '../../../shared/ui/CalendarDateInput';
import { useSelector } from 'react-redux';
import { selectUsers } from '../../../entities/user/model/selectors';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ошибка запроса';
}

const DEFAULT_VOLUME = '1';
const DEFAULT_UNIT = 'кг';
const DATE_YMD = /^\d{4}-\d{2}-\d{2}$/;
const FORM_FIELD_SLOT_MIN_HEIGHT = 80;
const MAX_EXECUTOR_NAME_LENGTH = 20;
const MAX_NOTES_LENGTH = 50;

type WorkLogFormValues = {
  workDate: string;
  workTypeId: string | null;
  volume: string;
  unit: string;
  executorFullName: string;
  notes: string;
};

type WorkLogFormErrors = Partial<Record<keyof WorkLogFormValues, string>>;

type WorkLogFormMode = 'create' | 'update';

type WorkLogMutationResult = {
  id: string;
  workDate: string;
  workTypeId: string;
  volume: string | number;
  unit: string;
  executorFullName: string;
  notes: string | null;
  version: number;
  createdAt: string | Date;
  updatedAt: string | Date;
};

type WorkLogServerRecord = {
  id: string;
  workDate: string;
  workTypeId: string;
  volume: string | number;
  unit: string;
  executorFullName: string;
  notes: string | null;
  version: number;
  createdAt?: string;
  updatedAt?: string;
};

type WorkLogConflictData = {
  attemptedVersion?: number;
  changedByUser?: {
    id: string;
    fullName: string;
    role: string;
  } | null;
  conflictVersion?: number | null;
  serverRecord?: WorkLogServerRecord | null;
};

type WorkLogConflictError = Error & {
  data?: {
    appCode?: string;
    appData?: WorkLogConflictData | null;
  };
  shape?: {
    data?: {
      appCode?: string;
      appData?: WorkLogConflictData | null;
    };
  };
};

const getInitialValues = (): WorkLogFormValues => ({
  workDate: getTodayDateString(),
  workTypeId: null,
  volume: DEFAULT_VOLUME,
  unit: DEFAULT_UNIT,
  executorFullName: '',
  notes: '',
});

function getValuesFromEntry(entry: WorkLogEntry): WorkLogFormValues {
  return {
    workDate: entry.workDate,
    workTypeId: entry.workType.id,
    volume: entry.volume,
    unit: entry.unit,
    executorFullName: entry.executorFullName,
    notes: entry.notes ?? '',
  };
}

function getValuesFromServerRecord(record: WorkLogServerRecord): WorkLogFormValues {
  return {
    workDate: record.workDate,
    workTypeId: record.workTypeId,
    volume: String(record.volume),
    unit: record.unit,
    executorFullName: record.executorFullName,
    notes: record.notes ?? '',
  };
}

function toIsoString(value: string | Date | undefined) {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : value;
}

function buildWorkLogEntry(result: WorkLogMutationResult, workTypeNameById: Map<string, string>): WorkLogEntry {
  return {
    id: result.id,
    workDate: result.workDate,
    workType: {
      id: result.workTypeId,
      name: workTypeNameById.get(result.workTypeId) ?? result.workTypeId,
    },
    volume: String(result.volume),
    unit: result.unit,
    executorFullName: result.executorFullName,
    notes: result.notes,
    version: result.version,
    createdAt: toIsoString(result.createdAt),
    updatedAt: toIsoString(result.updatedAt),
  };
}

function normalizeValues(values: WorkLogFormValues): WorkLogFormValues {
  return {
    workDate: values.workDate.trim(),
    workTypeId: values.workTypeId,
    volume: values.volume.trim(),
    unit: values.unit.trim(),
    executorFullName: values.executorFullName.trim(),
    notes: values.notes.trim(),
  };
}

function isSameValues(left: WorkLogFormValues, right: WorkLogFormValues) {
  const normalizedLeft = normalizeValues(left);
  const normalizedRight = normalizeValues(right);

  return (
    normalizedLeft.workDate === normalizedRight.workDate &&
    normalizedLeft.workTypeId === normalizedRight.workTypeId &&
    normalizedLeft.volume === normalizedRight.volume &&
    normalizedLeft.unit === normalizedRight.unit &&
    normalizedLeft.executorFullName === normalizedRight.executorFullName &&
    normalizedLeft.notes === normalizedRight.notes
  );
}

const workLogFormValidators = {
  workDate: ({ workDate }: WorkLogFormValues) => {
    const value = workDate.trim();
    if (!value) return 'Укажите дату';
    if (!DATE_YMD.test(value)) return 'Укажите дату в формате YYYY-MM-DD';
    if (value > getTodayDateString()) return 'Дата работ не может быть в будущем';
    return null;
  },
  workTypeId: ({ workTypeId }: WorkLogFormValues) => (workTypeId ? null : 'Укажите тип работ'),
  volume: ({ volume }: WorkLogFormValues) => {
    const value = volume.trim();
    const numericValue = Number(value);
    if (!value) return 'Укажите объём';
    if (!Number.isFinite(numericValue)) return 'Объём должен быть числом';
    if (numericValue <= 0) return 'Объём должен быть больше 0';
    return null;
  },
  unit: ({ unit }: WorkLogFormValues) => (unit.trim() ? null : 'Укажите единицу измерения'),
  executorFullName: ({ executorFullName }: WorkLogFormValues) => (
    !executorFullName.trim()
      ? 'Укажите исполнителя'
      : executorFullName.trim().length > MAX_EXECUTOR_NAME_LENGTH
        ? `Исполнитель не должен превышать ${MAX_EXECUTOR_NAME_LENGTH} символов`
        : null
  ),
  notes: ({ notes }: WorkLogFormValues) => (
    notes.trim().length > MAX_NOTES_LENGTH ? `Примечания не должны превышать ${MAX_NOTES_LENGTH} символов` : null
  ),
} satisfies Partial<Record<keyof WorkLogFormValues, (values: WorkLogFormValues) => string | null>>;

function validateWorkLogForm(values: WorkLogFormValues): WorkLogFormErrors {
  return (Object.keys(workLogFormValidators) as Array<keyof typeof workLogFormValidators>).reduce<WorkLogFormErrors>(
    (errors, field) => {
      const error = workLogFormValidators[field](values);
      if (error) {
        errors[field] = error;
      }

      return errors;
    },
    {},
  );
}

function hasValidationErrors(errors: WorkLogFormErrors) {
  return Object.keys(errors).length > 0;
}

function getConflictRecord(error: unknown) {
  const conflictError = error as WorkLogConflictError;
  const data = conflictError.data?.appCode ? conflictError.data : conflictError.shape?.data;

  if (data?.appCode !== 'VERSION_CONFLICT') return null;

  const serverRecord = data.appData?.serverRecord ?? null;
  if (!serverRecord) return null;

  return {
    changedByUser: data.appData?.changedByUser ?? null,
    serverRecord,
  };
}

function formatOptionalValue(value: string | null | undefined) {
  return value?.trim() ? value : '—';
}

function FormFieldSlot({ children }: { children: ReactNode }) {
  return <Box style={{ minHeight: FORM_FIELD_SLOT_MIN_HEIGHT }}>{children}</Box>;
}

export function WorkLogEntryForm({
  entry,
  opened,
  onClose,
  onSaved,
  onWorkTypeCreated,
}: {
  entry?: WorkLogEntry | null;
  opened: boolean;
  onClose: () => void;
  onSaved: (payload: { mode: WorkLogFormMode; entry: WorkLogEntry }) => void;
  onWorkTypeCreated: () => void;
}) {
  const mode: WorkLogFormMode = entry ? 'update' : 'create';
  const [createWorkLog, createWorkLogState] = useWorkLogsCreateMutation();
  const [updateWorkLog, updateWorkLogState] = useWorkLogsUpdateMutation();
  const [createWorkType] = useWorkTypesCreateMutation();
  const { data: workTypes = [] } = useWorkTypesListQuery(undefined);
  const users = useSelector(selectUsers);
  const [values, setValues] = useState(getInitialValues);
  const [baseValues, setBaseValues] = useState(getInitialValues);
  const [baseVersion, setBaseVersion] = useState<number | null>(null);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [conflictRecord, setConflictRecord] = useState<WorkLogServerRecord | null>(null);
  const [conflictChangedByUser, setConflictChangedByUser] = useState<WorkLogConflictData['changedByUser']>(null);
  const errors = useMemo(() => validateWorkLogForm(values), [values]);
  const isDirty = useMemo(() => !isSameValues(values, baseValues), [baseValues, values]);
  const isSaveDisabled = (mode === 'update' && !isDirty) || (validationAttempted && hasValidationErrors(errors));
  const visibleErrors = validationAttempted ? errors : {};
  const isSaving = createWorkLogState.isLoading || updateWorkLogState.isLoading;
  const workTypeNameById = useMemo(() => new Map(workTypes.map((item) => [item.id, item.name])), [workTypes]);
  const executorOptions = useMemo(() => users.map((user) => user.name), [users]);
  const conflictRows = useMemo(() => {
    if (!conflictRecord) return [];

    const serverValues = getValuesFromServerRecord(conflictRecord);
    const fields: Array<{ field: keyof WorkLogFormValues; label: string; format?: (value: string | null) => string }> = [
      { field: 'workDate', label: 'Дата' },
      { field: 'workTypeId', label: 'Тип работ', format: (value) => value ? workTypeNameById.get(value) ?? value : '—' },
      { field: 'volume', label: 'Объём' },
      { field: 'unit', label: 'Единица' },
      { field: 'executorFullName', label: 'Исполнитель' },
      { field: 'notes', label: 'Примечания', format: formatOptionalValue },
    ];

    return fields
      .map(({ field, format, label }) => {
        const formatValue = format ?? formatOptionalValue;
        const serverValue = serverValues[field];
        const userValue = values[field];

        return {
          field,
          label,
          serverValue: formatValue(serverValue),
          userValue: formatValue(userValue),
          changed: serverValue !== userValue,
        };
      })
      .filter((row) => row.changed);
  }, [conflictRecord, values, workTypeNameById]);

  useEffect(() => {
    if (!opened) return;

    const nextValues = entry ? getValuesFromEntry(entry) : getInitialValues();
    setValues(nextValues);
    setBaseValues(nextValues);
    setBaseVersion(entry?.version ?? null);
    setValidationAttempted(false);
    setConflictRecord(null);
    setConflictChangedByUser(null);
  }, [entry, opened]);

  const setField = <Field extends keyof WorkLogFormValues>(field: Field, value: WorkLogFormValues[Field]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setConflictRecord(null);
    setConflictChangedByUser(null);
  };

  const resetForm = () => {
    setValues(getInitialValues());
    setBaseValues(getInitialValues());
    setBaseVersion(null);
    setValidationAttempted(false);
    setConflictRecord(null);
    setConflictChangedByUser(null);
  };

  const save = async (versionOverride?: number) => {
    setValidationAttempted(true);

    const nextErrors = validateWorkLogForm(values);
    if (hasValidationErrors(nextErrors)) {
      return;
    }

    const workTypeId = values.workTypeId;
    if (!workTypeId) return;

    try {
      const payload = {
        workDate: values.workDate.trim(),
        workTypeId,
        volume: values.volume.trim(),
        unit: values.unit.trim(),
        executorFullName: values.executorFullName.trim(),
        notes: values.notes.trim() || null,
      };

      if (mode === 'create') {
        const created = await createWorkLog(payload).unwrap();
        onSaved({ mode: 'create', entry: buildWorkLogEntry(created as WorkLogMutationResult, workTypeNameById) });
        notifications.show({ color: 'green', message: 'Запись журнала создана' });
        resetForm();
        onClose();
        return;
      }

      if (!entry) return;

      const updated = await updateWorkLog({
        id: entry.id,
        version: versionOverride ?? conflictRecord?.version ?? baseVersion ?? entry.version,
        ...payload,
      }).unwrap();
      setConflictRecord(null);
      setConflictChangedByUser(null);
      setBaseValues(values);
      setBaseVersion(null);
      setValidationAttempted(false);
      onSaved({ mode: 'update', entry: buildWorkLogEntry(updated as WorkLogMutationResult, workTypeNameById) });
      notifications.show({ color: 'green', message: 'Запись журнала обновлена' });
      onClose();
    } catch (e) {
      const serverRecord = getConflictRecord(e);
      if (serverRecord) {
        setConflictRecord(serverRecord.serverRecord);
        setConflictChangedByUser(serverRecord.changedByUser);
        setBaseValues(getValuesFromServerRecord(serverRecord.serverRecord));
        setBaseVersion(serverRecord.serverRecord.version);
        notifications.show({ color: 'yellow', message: 'Запись уже изменилась на сервере' });
        return;
      }

      notifications.show({
        color: 'red',
        message: getErrorMessage(e) || (mode === 'create' ? 'Не удалось создать запись журнала' : 'Не удалось обновить запись журнала'),
      });
    }
  };

  const keepServerVersion = () => {
    if (!conflictRecord) return;

    const serverValues = getValuesFromServerRecord(conflictRecord);
    setValues(serverValues);
    setBaseValues(serverValues);
    setBaseVersion(conflictRecord.version);
    setConflictRecord(null);
    setConflictChangedByUser(null);
    onSaved({
      mode: 'update',
      entry: {
        id: conflictRecord.id,
        workDate: serverValues.workDate,
        workType: {
          id: conflictRecord.workTypeId,
          name: workTypeNameById.get(conflictRecord.workTypeId) ?? conflictRecord.workTypeId,
        },
        volume: serverValues.volume,
        unit: serverValues.unit,
        executorFullName: serverValues.executorFullName,
        notes: serverValues.notes || null,
        version: conflictRecord.version,
        createdAt: conflictRecord.createdAt ?? new Date().toISOString(),
        updatedAt: conflictRecord.updatedAt ?? new Date().toISOString(),
      },
    });
    notifications.show({ color: 'blue', message: 'На фронте оставлена версия сервера' });
    onClose();
  };

  const createType = async (name: string) => {
    try {
      const wt = await createWorkType({ name: name.trim(), defaultUnit: DEFAULT_UNIT }).unwrap();
      setField('workTypeId', wt.id);
      onWorkTypeCreated();
      notifications.show({ color: 'green', message: 'Тип работ добавлен' });
    } catch (e) {
      notifications.show({ color: 'red', message: getErrorMessage(e) || 'Не удалось добавить тип работ' });
    }
  };

  return (
    <>
      <Modal opened={opened} onClose={onClose} title={mode === 'create' ? 'Создать запись журнала' : 'Редактировать запись журнала'}>
        <Stack gap="xs">
          <FormFieldSlot>
            <CalendarDateInput
              error={visibleErrors.workDate}
              label="Дата"
              value={values.workDate}
              withAsterisk
              onChange={(value) => setField('workDate', value)}
            />
          </FormFieldSlot>
          <FormFieldSlot>
            <WorkTypeSelect
              error={visibleErrors.workTypeId}
              value={values.workTypeId}
              withAsterisk
              onChange={(value) => setField('workTypeId', value)}
              onCreate={createType}
            />
          </FormFieldSlot>
          <FormFieldSlot>
            <TextInput
              error={visibleErrors.volume}
              label="Объём"
              value={values.volume}
              withAsterisk
              onChange={(e) => setField('volume', e.currentTarget.value)}
            />
          </FormFieldSlot>
          <FormFieldSlot>
            <TextInput
              error={visibleErrors.unit}
              label="Единица измерения"
              value={values.unit}
              withAsterisk
              onChange={(e) => setField('unit', e.currentTarget.value)}
            />
          </FormFieldSlot>
          <FormFieldSlot>
            <Autocomplete
              error={visibleErrors.executorFullName}
              label="Исполнитель"
              data={executorOptions}
              value={values.executorFullName}
              withAsterisk
              maxLength={MAX_EXECUTOR_NAME_LENGTH}
              onChange={(value) => setField('executorFullName', value)}
              onOptionSubmit={(value) => setField('executorFullName', value)}
            />
          </FormFieldSlot>
          <FormFieldSlot>
            <Textarea
              error={visibleErrors.notes}
              label="Примечания"
              value={values.notes}
              minRows={2}
              maxRows={2}
              autosize={false}
              maxLength={MAX_NOTES_LENGTH}
              onChange={(e) => setField('notes', e.currentTarget.value)}
            />
          </FormFieldSlot>
          <Button disabled={isSaveDisabled || Boolean(conflictRecord)} onClick={() => save()} loading={isSaving}>Сохранить</Button>
        </Stack>
      </Modal>
      <Modal
        opened={Boolean(conflictRecord)}
        onClose={keepServerVersion}
        size="lg"
        title={conflictRecord ? `Конфликт версий: на сервере версия ${conflictRecord.version}` : 'Конфликт версий'}
        zIndex={300}
      >
        <Stack gap="md">
          <Alert color="yellow">
            <Stack gap={4}>
              <Text size="sm">
                Запись изменилась после открытия формы. Можно сохранить ваши значения поверх текущей версии сервера или оставить серверную версию.
              </Text>
              {conflictChangedByUser ? (
                <Text fw={600} size="sm">
                  Текущую версию сделал: {conflictChangedByUser.fullName}
                </Text>
              ) : null}
            </Stack>
          </Alert>
          {conflictRows.length > 0 ? (
            <Table withColumnBorders withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Поле</Table.Th>
                  <Table.Th>Ваш вариант</Table.Th>
                  <Table.Th>Сервер</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {conflictRows.map((row) => (
                  <Table.Tr key={row.field}>
                    <Table.Td>{row.label}</Table.Td>
                    <Table.Td>{row.userValue}</Table.Td>
                    <Table.Td>{row.serverValue}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          ) : null}
          <Group justify="flex-end">
            <Button variant="light" onClick={keepServerVersion}>Оставить серверную</Button>
            <Button
              disabled={hasValidationErrors(errors)}
              loading={isSaving}
              onClick={() => {
                if (conflictRecord) {
                  void save(conflictRecord.version);
                }
              }}
            >
              Сохранить поверх
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
