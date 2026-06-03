import { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { rootReducer } from '../app/store/rootReducer';
import { appApi } from '../shared/api/appApi';
import type { AppDispatch } from '../app/store';

export function renderWithStore(
  ui: ReactNode,
  preloadedState?: Partial<ReturnType<typeof rootReducer>>,
  prepareStore?: (store: { dispatch: AppDispatch; getState: () => ReturnType<typeof rootReducer> }) => void,
) {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(appApi.middleware),
    preloadedState: preloadedState as never,
  });

  prepareStore?.(store);

  return {
    ...render(
      <Provider store={store}>
        <MantineProvider>{ui}</MantineProvider>
      </Provider>,
    ),
    store,
  };
}
