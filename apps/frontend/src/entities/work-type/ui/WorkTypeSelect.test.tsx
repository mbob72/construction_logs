import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { WorkTypeSelect } from './WorkTypeSelect';
import { renderWithStore } from '../../../tests/test-utils';
import { appApi } from '../../../shared/api/appApi';

const workTypes = [{ id: '1', name: 'Земляные работы', defaultUnit: 'м3', isActive: true }];

describe('WorkTypeSelect', () => {
  it('shows add button without exact match', async () => {
    const user = userEvent.setup();
    const { findByText, getByRole } = renderWithStore(
      <WorkTypeSelect value={null} onChange={vi.fn()} onCreate={vi.fn()} />,
      undefined,
      (store) => {
        store.dispatch(appApi.util.upsertQueryData('workTypesList', undefined, workTypes));
      },
    );
    await user.type(getByRole('textbox', { name: 'Тип работ' }), 'Бетон');
    expect(await findByText('Добавить «Бетон» в список')).toBeInTheDocument();
  });

  it('hides add button with exact match', async () => {
    const user = userEvent.setup();
    const { getByRole, queryByText } = renderWithStore(
      <WorkTypeSelect value={null} onChange={vi.fn()} onCreate={vi.fn()} />,
      undefined,
      (store) => {
        store.dispatch(appApi.util.upsertQueryData('workTypesList', undefined, workTypes));
      },
    );
    await user.type(getByRole('textbox', { name: 'Тип работ' }), 'земляные работы');
    expect(queryByText('Добавить «земляные работы» в список')).toBeNull();
  });

  it('blocks create with name longer than 50 chars', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    const { getByRole, getByText } = renderWithStore(
      <WorkTypeSelect value={null} onChange={vi.fn()} onCreate={onCreate} />,
    );

    await user.type(getByRole('textbox', { name: 'Тип работ' }), 'А'.repeat(51));

    expect(getByText('Название типа работ не должно превышать 50 символов')).toBeInTheDocument();
    expect(getByRole('button', { name: /Добавить/ })).toBeDisabled();
    expect(onCreate).not.toHaveBeenCalled();
  });
});
