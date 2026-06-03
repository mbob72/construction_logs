import { describe, expect, it } from 'vitest';
import { hasExactMatch, normalize } from './workType.utils';

const items = [{ id: '1', name: 'Concrete pour', defaultUnit: 'm3', isActive: true }];

describe('work type logic', () => {
  it('normalize', () => expect(normalize('  TeSt  ')).toBe('test'));
  it('exact match', () => expect(hasExactMatch(items, 'concrete pour')).toBe(true));
  it('no exact match', () => expect(hasExactMatch(items, 'pour')).toBe(false));
  it('empty search', () => expect(hasExactMatch(items, '  ')).toBe(false));
});
