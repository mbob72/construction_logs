import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { trpcClient, RouterInputs, RouterOutputs } from './trpcClient';

export const appApi = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery<Error>(),
  endpoints: (builder) => ({
    demoUsersList: builder.query<RouterOutputs['demoUsers']['list'], void>({
      queryFn: async () => {
        try {
          return { data: await trpcClient.demoUsers.list.query() };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workLogsList: builder.query<RouterOutputs['workLogs']['list'], RouterInputs['workLogs']['list']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workLogs.list.query(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workLogsStatus: builder.query<RouterOutputs['workLogs']['status'], RouterInputs['workLogs']['status']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workLogs.status.query(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workLogsCreate: builder.mutation<RouterOutputs['workLogs']['create'], RouterInputs['workLogs']['create']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workLogs.create.mutate(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workLogsUpdate: builder.mutation<RouterOutputs['workLogs']['update'], RouterInputs['workLogs']['update']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workLogs.update.mutate(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workLogsDelete: builder.mutation<RouterOutputs['workLogs']['delete'], RouterInputs['workLogs']['delete']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workLogs.delete.mutate(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workTypesList: builder.query<RouterOutputs['workTypes']['list'], RouterInputs['workTypes']['list']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workTypes.list.query(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
    workTypesCreate: builder.mutation<RouterOutputs['workTypes']['create'], RouterInputs['workTypes']['create']>({
      queryFn: async (input) => {
        try {
          return { data: await trpcClient.workTypes.create.mutate(input) };
        } catch (error) {
          return { error: error as Error };
        }
      },
    }),
  }),
});

export const {
  useDemoUsersListQuery,
  useWorkLogsListQuery,
  useWorkLogsStatusQuery,
  useWorkLogsCreateMutation,
  useWorkLogsUpdateMutation,
  useWorkLogsDeleteMutation,
  useWorkTypesListQuery,
  useWorkTypesCreateMutation,
} = appApi;
