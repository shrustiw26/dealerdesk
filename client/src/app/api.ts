import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from './store';
import type { AppNotification, DashboardStats, Lead, LeadInsight, LeadStage, TestRide, User } from '../types';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL || '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Lead', 'TestRide', 'Dashboard', 'Notification'],
  endpoints: (build) => ({
    login: build.mutation<{ token: string; user: User }, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    getUsers: build.query<{ _id: string; name: string; role: string }[], void>({
      query: () => '/auth/users',
    }),
    getLeads: build.query<Lead[], { stage?: LeadStage; q?: string } | void>({
      query: (params) => ({ url: '/leads', params: params ?? undefined }),
      providesTags: (result) =>
        result ? [...result.map((l) => ({ type: 'Lead' as const, id: l._id })), { type: 'Lead', id: 'LIST' }] : [{ type: 'Lead', id: 'LIST' }],
    }),
    getDueFollowUps: build.query<Lead[], void>({
      query: () => '/leads/follow-ups/due',
      providesTags: [{ type: 'Lead', id: 'LIST' }],
    }),
    getLead: build.query<Lead, string>({
      query: (id) => `/leads/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Lead', id }],
    }),
    createLead: build.mutation<Lead, Partial<Lead> & { assignedTo?: string }>({
      query: (body) => ({ url: '/leads', method: 'POST', body }),
      invalidatesTags: [{ type: 'Lead', id: 'LIST' }, 'Dashboard'],
    }),
    updateLead: build.mutation<Lead, { id: string } & Partial<Omit<Lead, 'assignedTo'>> & { assignedTo?: string }>({
      query: ({ id, ...body }) => ({ url: `/leads/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Lead', id }, { type: 'Lead', id: 'LIST' }, 'Dashboard'],
    }),
    addActivity: build.mutation<Lead, { id: string; note: string }>({
      query: ({ id, note }) => ({ url: `/leads/${id}/activities`, method: 'POST', body: { note } }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Lead', id }],
    }),
    getInsight: build.mutation<LeadInsight, string>({
      query: (id) => ({ url: `/leads/${id}/insight`, method: 'POST' }),
    }),
    getTestRides: build.query<TestRide[], void>({
      query: () => '/test-rides',
      providesTags: ['TestRide'],
    }),
    scheduleTestRide: build.mutation<TestRide, { lead: string; model: string; scheduledAt: string }>({
      query: (body) => ({ url: '/test-rides', method: 'POST', body }),
      invalidatesTags: ['TestRide', { type: 'Lead', id: 'LIST' }, 'Dashboard'],
    }),
    updateTestRide: build.mutation<TestRide, { id: string; status?: TestRide['status']; feedback?: string }>({
      query: ({ id, ...body }) => ({ url: `/test-rides/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['TestRide', 'Dashboard'],
    }),
    getDashboard: build.query<DashboardStats, void>({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
    }),
    getNotifications: build.query<{ items: AppNotification[]; unread: number }, void>({
      query: () => '/notifications',
      providesTags: ['Notification'],
    }),
    markNotificationRead: build.mutation<AppNotification, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const {
  useLoginMutation,
  useGetUsersQuery,
  useGetLeadsQuery,
  useGetDueFollowUpsQuery,
  useGetLeadQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useAddActivityMutation,
  useGetInsightMutation,
  useGetTestRidesQuery,
  useScheduleTestRideMutation,
  useUpdateTestRideMutation,
  useGetDashboardQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = api;
