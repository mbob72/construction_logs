import { describe, expect, it } from 'vitest';
import { UserSelector } from './UserSelector';
import { renderWithStore } from '../../../tests/test-utils';

describe('UserSelector', () => {
  it('shows selector', () => {
    const { getAllByLabelText } = renderWithStore(<UserSelector />);
    expect(getAllByLabelText('Выбор пользователя')[0]).toBeInTheDocument();
  });
});
