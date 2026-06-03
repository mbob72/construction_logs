import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { WorkTypeSelect } from './WorkTypeSelect';
import { renderWithStore } from '../../../tests/test-utils';
import { appApi } from '../../../shared/api/appApi';

const workTypes = [{ id: '1', name: 'Earthworks', defaultUnit: 'm3', isActive: true }];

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
    await user.type(getByRole('combobox'), 'Concrete');
    expect(await findByText('Add "Concrete" to list')).toBeInTheDocument();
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
    await user.type(getByRole('combobox'), 'earthworks');
    expect(queryByText('Add "earthworks" to list')).toBeNull();
  });
});
