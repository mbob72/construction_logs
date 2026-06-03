import { describe, expect, it } from 'vitest';
import { selectUser, userReducer } from './userSlice';

describe('userSlice', () => {
  it('select user', () => {
    const state = userReducer(undefined, selectUser('user-2'));
    expect(state.selectedUserId).toBe('user-2');
  });

  it('reset selected user', () => {
    const withUser = userReducer(undefined, selectUser('user-2'));
    const reset = userReducer(withUser, selectUser(null));
    expect(reset.selectedUserId).toBeNull();
  });
});
