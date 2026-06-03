import { Box, Button, Modal, Stack, TextInput } from '@mantine/core';
import { type ReactNode, useMemo, useState } from 'react';
import { WorkTypeSelect } from '../../../entities/work-type/ui/WorkTypeSelect';
import { notifications } from '@mantine/notifications';
import { useWorkLogsCreateMutation, useWorkTypesCreateMutation } from '../../../shared/api/appApi';
import { CalendarDateInput, getTodayDateString } from '../../../shared/ui/CalendarDateInput';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ошибка запроса';
}

const DEFAULT_VOLUME = '1';
const DEFAULT_UNIT = 'кг';
const DATE_YMD = /^\d{4}-\d{2}-\d{2}$/;
const FORM_FIELD_SLOT_MIN_HEIGHT = 80;

type WorkLogFormValues = {
  workDate: string;
  workTypeId: string | null;
  volume: string;
  unit: string;
  executorFullName: string;
  notes: string;
};

type WorkLogFormErrors = Partial<Record<keyof WorkLogFormValues, string>>;

const getInitialValues = (): WorkLogFormValues => ({
  workDate: getTodayDateString(),
  workTypeId: null,
  volume: DEFAULT_VOLUME,
  unit: DEFAULT_UNIT,
  executorFullName: '',
  notes: '',
});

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
    executorFullName.trim() ? null : 'Укажите исполнителя'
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

function FormFieldSlot({ children }: { children: ReactNode }) {
  return <Box style={{ minHeight: FORM_FIELD_SLOT_MIN_HEIGHT }}>{children}</Box>;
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
  const [values, setValues] = useState(getInitialValues);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const errors = useMemo(() => validateWorkLogForm(values), [values]);
  const isSaveDisabled = validationAttempted && hasValidationErrors(errors);
  const visibleErrors = validationAttempted ? errors : {};

  const setField = <Field extends keyof WorkLogFormValues>(field: Field, value: WorkLogFormValues[Field]) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setValues(getInitialValues());
    setValidationAttempted(false);
  };

  const save = async () => {
    setValidationAttempted(true);

    const nextErrors = validateWorkLogForm(values);
    if (hasValidationErrors(nextErrors)) {
      return;
    }

    const workTypeId = values.workTypeId;
    if (!workTypeId) return;

    try {
      await createWorkLog({
        workDate: values.workDate.trim(),
        workTypeId,
        volume: values.volume.trim(),
        unit: values.unit.trim(),
        executorFullName: values.executorFullName.trim(),
        notes: values.notes.trim() || null,
      }).unwrap();
      onSaved();
      notifications.show({ color: 'green', message: 'Запись журнала создана' });
      resetForm();
      onClose();
    } catch (e) {
      notifications.show({ color: 'red', message: getErrorMessage(e) || 'Не удалось создать запись журнала' });
    }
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
    <Modal opened={opened} onClose={onClose} title="Создать запись журнала">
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
          <TextInput
            error={visibleErrors.executorFullName}
            label="Исполнитель"
            value={values.executorFullName}
            withAsterisk
            onChange={(e) => setField('executorFullName', e.currentTarget.value)}
          />
        </FormFieldSlot>
        <FormFieldSlot>
          <TextInput label="Примечания" value={values.notes} onChange={(e) => setField('notes', e.currentTarget.value)} />
        </FormFieldSlot>
        <Button disabled={isSaveDisabled} onClick={save} loading={createWorkLogState.isLoading}>Сохранить</Button>
      </Stack>
    </Modal>
  );
}
