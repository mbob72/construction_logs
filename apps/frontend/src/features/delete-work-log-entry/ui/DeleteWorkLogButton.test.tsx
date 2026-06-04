import { MantineProvider } from '@mantine/core';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteWorkLogButton } from './DeleteWorkLogButton';

const { deleteWorkLog, showNotification } = vi.hoisted(() => ({
  deleteWorkLog: vi.fn(),
  showNotification: vi.fn(),
}));

vi.mock('../../../shared/api/appApi', () => ({
  useWorkLogsDeleteMutation: () => [deleteWorkLog, { isLoading: false }],
}));

vi.mock('@mantine/notifications', () => ({
  notifications: {
    show: showNotification,
  },
}));

const entry = {
  id: 'entry-1',
  workDate: '2026-06-04',
  workType: { id: 'work-type-1', name: 'Бетон' },
  volume: '5',
  unit: 'м3',
  executorFullName: 'Иван Петров',
  notes: 'Готово',
  version: 1,
  createdAt: '2026-06-04T00:00:00.000Z',
  updatedAt: '2026-06-04T00:00:00.000Z',
};

function renderButton(props: Partial<Parameters<typeof DeleteWorkLogButton>[0]> = {}) {
  return render(
    <MantineProvider>
      <DeleteWorkLogButton entry={entry} onDeleted={vi.fn()} {...props} />
    </MantineProvider>,
  );
}

describe('DeleteWorkLogButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteWorkLog.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true }) });
  });

  it('opens confirm modal and deletes entry after confirmation', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    const { findByText, findByRole, getByRole } = renderButton({ onDeleted });

    await user.click(getByRole('button', { name: 'Удалить запись' }));

    expect(await findByText('Удалить запись')).toBeInTheDocument();

    await user.click(await findByRole('button', { name: 'Удалить' }));

    await waitFor(() => expect(deleteWorkLog).toHaveBeenCalledWith({ id: 'entry-1' }));
    expect(onDeleted).toHaveBeenCalledWith(entry);
  });

  it('shows error toast when delete fails', async () => {
    const user = userEvent.setup();
    deleteWorkLog.mockReturnValue({ unwrap: vi.fn().mockRejectedValue(new Error('Удаление недоступно')) });
    const onDeleted = vi.fn();
    const { findByRole, getByRole } = renderButton({ onDeleted });

    await user.click(getByRole('button', { name: 'Удалить запись' }));
    await user.click(await findByRole('button', { name: 'Удалить' }));

    await waitFor(() =>
      expect(showNotification).toHaveBeenCalledWith({
        color: 'red',
        message: 'Удаление недоступно',
      }),
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
