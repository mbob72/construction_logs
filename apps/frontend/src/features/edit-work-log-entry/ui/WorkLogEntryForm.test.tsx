import { MantineProvider } from '@mantine/core';
import { fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayDateString } from '../../../shared/ui/CalendarDateInput';
import { WorkLogEntryForm } from './WorkLogEntryForm';

const createWorkLog = vi.fn();
const createWorkType = vi.fn();

vi.mock('../../../shared/api/appApi', () => ({
  useWorkLogsCreateMutation: () => [createWorkLog, { isLoading: false }],
  useWorkTypesCreateMutation: () => [createWorkType, { isLoading: false }],
  useWorkTypesListQuery: () => ({ data: [] }),
}));

vi.mock('@mantine/notifications', () => ({
  notifications: {
    show: vi.fn(),
  },
}));

function renderForm() {
  return render(
    <MantineProvider>
      <WorkLogEntryForm
        opened={true}
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onWorkTypeCreated={vi.fn()}
      />
    </MantineProvider>,
  );
}

describe('WorkLogEntryForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createWorkLog.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ id: 'entry-1' }) });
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
    fireEvent.change(getByLabelText(/^Исполнитель/), { target: { value: 'Иван Петров' } });
    await user.type(getByRole('combobox'), 'Бетон');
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

    await user.type(getByRole('combobox'), 'Бетон');
    await user.click(await findByText('Добавить «Бетон» в список'));
    await waitFor(() => expect(createWorkType).toHaveBeenCalledOnce());
    fireEvent.change(getByLabelText(/^Дата/), { target: { value: getTodayDateString(previousDate) } });
    fireEvent.change(getByLabelText(/^Объём/), { target: { value: '5' } });
    fireEvent.change(getByLabelText(/^Единица измерения/), { target: { value: 'м3' } });
    fireEvent.change(getByLabelText(/^Исполнитель/), { target: { value: 'Иван Петров' } });
    fireEvent.change(getByLabelText('Примечания'), { target: { value: 'Готово' } });
    await user.click(getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(createWorkLog).toHaveBeenCalledOnce());

    expect(getByLabelText(/^Дата/)).toHaveValue(getTodayDateString());
    expect(getByLabelText(/^Объём/)).toHaveValue('1');
    expect(getByLabelText(/^Единица измерения/)).toHaveValue('кг');
    expect(getByLabelText(/^Исполнитель/)).toHaveValue('');
    expect(getByLabelText('Примечания')).toHaveValue('');
    expect(getByRole('combobox')).toHaveValue('');
  });
});
