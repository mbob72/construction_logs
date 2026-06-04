import { fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayDateString } from '../../../shared/ui/CalendarDateInput';
import { WorkLogEntryForm } from './WorkLogEntryForm';
import { renderWithStore } from '../../../tests/test-utils';

const createWorkLog = vi.fn();
const updateWorkLog = vi.fn();
const createWorkType = vi.fn();

vi.mock('../../../shared/api/appApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../shared/api/appApi')>();

  return {
    ...actual,
    useWorkLogsCreateMutation: () => [createWorkLog, { isLoading: false }],
    useWorkLogsUpdateMutation: () => [updateWorkLog, { isLoading: false }],
    useWorkTypesCreateMutation: () => [createWorkType, { isLoading: false }],
    useWorkTypesListQuery: () => ({ data: [] }),
  };
});

vi.mock('@mantine/notifications', () => ({
  notifications: {
    show: vi.fn(),
  },
}));

function renderForm(props: Partial<Parameters<typeof WorkLogEntryForm>[0]> = {}) {
  return renderWithStore(
    <WorkLogEntryForm
      opened={true}
      onClose={vi.fn()}
      onSaved={vi.fn()}
      onWorkTypeCreated={vi.fn()}
      {...props}
    />,
    {
      user: {
        selectedUserId: 'user-1',
        users: [
          { id: 'user-1', name: 'Иван Петров', role: 'worker' },
          { id: 'user-2', name: 'Сергей Иванов', role: 'brigadier' },
        ],
      },
    },
  );
}

describe('WorkLogEntryForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createWorkLog.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        id: 'entry-1',
        workDate: getTodayDateString(),
        workTypeId: 'work-type-1',
        volume: '1',
        unit: 'кг',
        executorFullName: 'Иван Петров',
        notes: null,
        version: 1,
        createdAt: '2026-06-04T00:00:00.000Z',
        updatedAt: '2026-06-04T00:00:00.000Z',
      }),
    });
    updateWorkLog.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        id: 'entry-1',
        workDate: getTodayDateString(),
        workTypeId: 'work-type-1',
        volume: '6',
        unit: 'м3',
        executorFullName: 'Иван Петров',
        notes: 'Готово',
        version: 4,
        createdAt: '2026-06-03T00:00:00.000Z',
        updatedAt: '2026-06-04T00:00:00.000Z',
      }),
    });
    createWorkType.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ id: 'work-type-1', name: 'Бетон', defaultUnit: 'кг', isActive: true }),
    });
  });

  it('uses current date by default', () => {
    const { getByLabelText } = renderForm();

    expect(getByLabelText(/^Дата/)).toHaveValue(getTodayDateString());
  });

  it('disables save after invalid attempt and enables it after required fields are fixed', async () => {
    const user = userEvent.setup();
    const { findByText, getByLabelText, getByRole, getByText, queryByText } = renderForm();
    const saveButton = getByRole('button', { name: 'Сохранить' });

    fireEvent.change(getByLabelText(/^Дата/), { target: { value: '' } });
    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '' } });
    fireEvent.change(getByLabelText(/^Единица измерения/), { target: { value: '' } });

    expect(saveButton).not.toBeDisabled();

    fireEvent.click(saveButton);

    expect(getByText('Укажите дату')).toBeInTheDocument();
    expect(getByText('Укажите тип работ')).toBeInTheDocument();
    expect(getByText('Укажите объём')).toBeInTheDocument();
    expect(getByText('Укажите единицу измерения')).toBeInTheDocument();
    expect(getByText('Укажите исполнителя')).toBeInTheDocument();
    expect(saveButton).toBeDisabled();

    fireEvent.change(getByLabelText(/^Дата/), { target: { value: getTodayDateString() } });
    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '1' } });
    fireEvent.change(getByLabelText(/^Единица измерения/), { target: { value: 'кг' } });
    fireEvent.change(getByRole('combobox', { name: 'Исполнитель' }), { target: { value: 'Иван Петров' } });
    await user.type(getByRole('textbox', { name: 'Тип работ' }), 'Бетон');
    await user.click(await findByText('Добавить «Бетон» в список'));
    await waitFor(() => expect(createWorkType).toHaveBeenCalledOnce());

    expect(queryByText('Укажите дату')).toBeNull();
    expect(queryByText('Укажите тип работ')).toBeNull();
    expect(queryByText('Укажите объём')).toBeNull();
    expect(queryByText('Укажите единицу измерения')).toBeNull();
    expect(queryByText('Укажите исполнителя')).toBeNull();
    expect(saveButton).not.toBeDisabled();
  });

  it('shows numeric validation message for volume', () => {
    const { getByLabelText, getByRole, getByText } = renderForm();

    fireEvent.change(getByLabelText(/^Объём/), { target: { value: 'abc' } });
    fireEvent.click(getByRole('button', { name: 'Сохранить' }));

    expect(getByText('Объём должен быть числом')).toBeInTheDocument();
  });

  it('clears form after successful save', async () => {
    const user = userEvent.setup();
    const { getByLabelText, getByRole, findByText } = renderForm();
    const previousDate = new Date();
    previousDate.setDate(previousDate.getDate() - 1);

    await user.type(getByRole('textbox', { name: 'Тип работ' }), 'Бетон');
    await user.click(await findByText('Добавить «Бетон» в список'));
    await waitFor(() => expect(createWorkType).toHaveBeenCalledOnce());
    fireEvent.change(getByLabelText(/^Дата/), { target: { value: getTodayDateString(previousDate) } });
    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '5' } });
    fireEvent.change(getByLabelText(/^Единица измерения/), { target: { value: 'м3' } });
    fireEvent.change(getByRole('combobox', { name: 'Исполнитель' }), { target: { value: 'Иван Петров' } });
    fireEvent.change(getByLabelText('Примечания'), { target: { value: 'Готово' } });
    await user.click(getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(createWorkLog).toHaveBeenCalledOnce());

    expect(getByLabelText(/^Дата/)).toHaveValue(getTodayDateString());
    expect(getByLabelText(/^Объём/)).toHaveValue('1');
    expect(getByLabelText(/^Единица измерения/)).toHaveValue('кг');
    expect(getByRole('combobox', { name: 'Исполнитель' })).toHaveValue('');
    expect(getByLabelText('Примечания')).toHaveValue('');
    expect(getByRole('textbox', { name: 'Тип работ' })).toHaveValue('');
  });

  it('shows validation for executor and notes length limits', async () => {
    const { getByLabelText, getByRole, getByText } = renderForm();

    fireEvent.change(getByRole('combobox', { name: 'Исполнитель' }), { target: { value: 'А'.repeat(21) } });
    fireEvent.change(getByLabelText('Примечания'), { target: { value: 'Б'.repeat(51) } });
    fireEvent.click(getByRole('button', { name: 'Сохранить' }));

    expect(getByText('Исполнитель не должен превышать 20 символов')).toBeInTheDocument();
    expect(getByText('Примечания не должны превышать 50 символов')).toBeInTheDocument();
  });

  it('updates entry only after form values changed', async () => {
    const user = userEvent.setup();
    const entry = {
      id: 'entry-1',
      workDate: getTodayDateString(),
      workType: { id: 'work-type-1', name: 'Бетон' },
      volume: '5',
      unit: 'м3',
      executorFullName: 'Иван Петров',
      notes: 'Готово',
      version: 3,
      createdAt: '2026-06-03T00:00:00.000Z',
      updatedAt: '2026-06-03T00:00:00.000Z',
    };
    const { getByLabelText, getByRole } = renderForm({ entry });
    const saveButton = getByRole('button', { name: 'Сохранить' });

    expect(saveButton).toBeDisabled();

    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '6' } });

    expect(saveButton).not.toBeDisabled();

    await user.click(saveButton);

    await waitFor(() => expect(updateWorkLog).toHaveBeenCalledOnce());
    expect(updateWorkLog).toHaveBeenCalledWith(expect.objectContaining({ id: 'entry-1', version: 3, volume: '6' }));
  });

  it('shows conflict diff and retries update with server version', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const conflictError = {
      shape: {
        data: {
          appCode: 'VERSION_CONFLICT',
          appData: {
            attemptedVersion: 3,
            changedByUser: { id: 'user-2', fullName: 'Сергей Иванов', role: 'brigadier' },
            conflictVersion: 4,
            serverRecord: {
              id: 'entry-1',
              workDate: getTodayDateString(),
              workTypeId: 'work-type-1',
              volume: '7',
              unit: 'м3',
              executorFullName: 'Серверный пользователь',
              notes: 'Серверная версия',
              version: 4,
              createdAt: '2026-06-03T00:00:00.000Z',
              updatedAt: '2026-06-04T00:00:00.000Z',
            },
          },
        },
      },
    };
    const unwrap = vi.fn().mockRejectedValueOnce(conflictError).mockResolvedValueOnce({
      id: 'entry-1',
      workDate: getTodayDateString(),
      workTypeId: 'work-type-1',
      volume: '6',
      unit: 'м3',
      executorFullName: 'Иван Петров',
      notes: 'Старая версия',
      version: 4,
      createdAt: '2026-06-03T00:00:00.000Z',
      updatedAt: '2026-06-04T00:00:00.000Z',
    });
    updateWorkLog.mockReturnValue({ unwrap });

    const entry = {
      id: 'entry-1',
      workDate: getTodayDateString(),
      workType: { id: 'work-type-1', name: 'Бетон' },
      volume: '5',
      unit: 'м3',
      executorFullName: 'Иван Петров',
      notes: 'Старая версия',
      version: 3,
      createdAt: '2026-06-03T00:00:00.000Z',
      updatedAt: '2026-06-03T00:00:00.000Z',
    };
    const { findByText, getAllByRole, getByLabelText, getByRole, getByText } = renderForm({ entry, onClose, onSaved });

    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '6' } });
    await user.click(getByRole('button', { name: 'Сохранить' }));

    expect(await findByText('Конфликт версий: на сервере версия 4')).toBeInTheDocument();
    expect(getByText('Редактировать запись журнала')).toBeInTheDocument();
    expect(getAllByRole('dialog')).toHaveLength(2);
    expect(getByText('Текущую версию сделал: Сергей Иванов')).toBeInTheDocument();
    expect(getByText('Ваш вариант')).toBeInTheDocument();
    expect(getByText('Сервер')).toBeInTheDocument();
    expect(getByText('6')).toBeInTheDocument();
    expect(getByText('7')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();

    await user.click(getByRole('button', { name: 'Сохранить поверх' }));

    await waitFor(() => expect(updateWorkLog).toHaveBeenCalledTimes(2));
    expect(updateWorkLog).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'entry-1', version: 4, volume: '6' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ mode: 'update', entry: expect.any(Object) }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
