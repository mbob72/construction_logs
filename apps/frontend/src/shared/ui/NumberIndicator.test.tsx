import { describe, expect, it } from 'vitest';
import { renderWithStore } from '../../tests/test-utils';
import { NumberIndicator } from './NumberIndicator';

describe('NumberIndicator', () => {
  it('renders integer, separator and fraction in fixed columns', () => {
    const { getByTestId, getByText } = renderWithStore(<NumberIndicator value="123.450" />);

    expect(getByText('123')).toBeInTheDocument();
    expect(getByText('.')).toBeInTheDocument();
    expect(getByText('450')).toBeInTheDocument();
    expect(getByTestId('number-indicator')).toHaveStyle('grid-template-columns: 7ch auto 3ch');
  });

  it('keeps separator column for integer values', () => {
    const { getByTestId, getByText } = renderWithStore(<NumberIndicator value="12" />);

    expect(getByText('12')).toBeInTheDocument();
    expect(getByTestId('number-indicator')).toHaveAccessibleName('12');
    expect(getByText('.')).toHaveStyle('visibility: hidden');
  });
});
