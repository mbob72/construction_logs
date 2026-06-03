import { describe, expect, it, vi } from 'vitest';
import { RefreshWorkLogButton } from './RefreshWorkLogButton';
import { renderWithStore } from '../../../tests/test-utils';

describe('RefreshWorkLogButton', () => {
  it('hidden when clean', () => {
    const { queryByText } = renderWithStore(<RefreshWorkLogButton isDirty={false} onRefresh={vi.fn()} />);
    expect(queryByText('Refresh list')).toBeNull();
  });

  it('visible when dirty', () => {
    const { getByText } = renderWithStore(<RefreshWorkLogButton isDirty={true} onRefresh={vi.fn()} />);
    expect(getByText('Refresh list')).toBeInTheDocument();
  });
});
