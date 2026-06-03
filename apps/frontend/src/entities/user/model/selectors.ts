import { RootState } from '../../../app/store/rootReducer';

export const selectUsers = (state: RootState) => state.user.users;
export const selectSelectedUserId = (state: RootState) => state.user.selectedUserId;
export const selectSelectedUser = (state: RootState) =>
  state.user.users.find((user) => user.id === state.user.selectedUserId) ?? null;
