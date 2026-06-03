import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { UserState } from './types';

const initialState: UserState = {
  selectedUserId: null,
  users: [],
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUsers(state, action: PayloadAction<UserState['users']>) {
      state.users = action.payload;
      if (state.selectedUserId && !state.users.some((u) => u.id === state.selectedUserId)) {
        state.selectedUserId = null;
      }
    },
    selectUser(state, action: PayloadAction<string | null>) { state.selectedUserId = action.payload; },
  },
});

export const { setUsers, selectUser } = userSlice.actions;
export const userReducer = userSlice.reducer;
