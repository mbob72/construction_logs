import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { RefreshWorkLogButton } from './RefreshWorkLogButton';
import { renderWithStore } from '../../../tests/test-utils';

describe('RefreshWorkLogButton', () => {
  it('refreshes directly when clean', () => {
    const onRefresh = vi.fn();
    const { getByRole, queryByText } = renderWithStore(<RefreshWorkLogButton isDirty={false} onRefresh={onRefresh} />);

    fireEvent.click(getByRole('button', { name: 'Обновить список' }));

    expect(onRefresh).toHaveBeenCalledOnce();
    expect(queryByText('Подтвердите обновление')).toBeNull();
  });

  it('highlights dirty state and waits for confirmation', () => {
    const onRefresh = vi.fn();
    const { getByRole } = renderWithStore(<RefreshWorkLogButton isDirty={true} onRefresh={onRefresh} />);

    const button = getByRole('button', { name: 'Обновить список' });
    fireEvent.click(button);

    expect(button).toHaveStyle('--button-bg: var(--mantine-color-orange-filled)');
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
