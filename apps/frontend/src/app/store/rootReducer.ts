import { combineReducers } from '@reduxjs/toolkit';
import { userReducer } from '../../entities/user/model/userSlice';
import { workLogReducer } from '../../entities/work-log/model/workLogSlice';
import { appApi } from '../../shared/api/appApi';

export const rootReducer = combineReducers({
  user: userReducer,
  workLog: workLogReducer,
  [appApi.reducerPath]: appApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;
