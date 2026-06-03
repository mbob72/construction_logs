import { configureStore } from '@reduxjs/toolkit';
import { rootReducer } from './rootReducer';
import { appApi } from '../../shared/api/appApi';
import { setSelectedDemoUserId } from '../../shared/api/authHeaders';
import { selectSelectedUserId } from '../../entities/user/model/selectors';

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(appApi.middleware),
});

let lastSelectedUserId = selectSelectedUserId(store.getState());
setSelectedDemoUserId(lastSelectedUserId);

store.subscribe(() => {
  const nextSelectedUserId = selectSelectedUserId(store.getState());
  if (nextSelectedUserId === lastSelectedUserId) return;
  lastSelectedUserId = nextSelectedUserId;
  setSelectedDemoUserId(nextSelectedUserId);
});

export type AppDispatch = typeof store.dispatch;
