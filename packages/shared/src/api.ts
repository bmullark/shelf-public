import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import type {
  CircleResponse,
  CircleShareSummary,
  CreateCircleShareRequest,
  UpdateCircleShareRequest,
  CircleFollowStatus,
  PersonDayResponse,
  CirclePreferences,
  Encouragement,
  SendEncouragementRequest,
  SendEncouragementResponse,
  CreateExpenseInput,
  GroupType,
  CreateSettlementInput,
  Expense,
  GroupBalances,
  GroupScheduleResponse,
  Settlement,
  User,
  Note,
  NoteQuery,
  NoteCounts,
  CreateNoteRequest,
  UpdateNoteRequest,
  IntegrationToken,
  CreateTicketRequest,
  MyTicket,
  Ticket,
  TicketStatus,
  CreatedIntegrationToken,
  CreateGuestListResponse,
  AttendanceStatus,
  CreateSubListRequest,
  OnboardingCompletion,
  Task,
  PinnedListSummary,
  ChoreSuggestionsResponse,
  Group,
  List,
  ListQuotaStatus,
  CalendarRange,
  CalendarResponse,
  EventPrep,
  EventOccurrence,
  EventOccurrencesResponse,
  EventDetailResponse,
  CreateEventRequest,
  UpdateEventRequest,
  SetOccurrenceRequest,
  WeeklyIntentStatus,
  RunUpPrompt,
  TaskType,
  DailyPlan,
  RolloverItem,
  RolloverAction,
  WeeklyPlan,
  WeeklyIntent,
  WeeklyCapacity,
  TaskCompletion,
  AuthResponse,
  TokenResponse,
  LoginCredentials,
  RegisterCredentials,
  CompletionMetadata,
  ListTemplateSummary,
  ListTemplate,
  CreateFromTemplateRequest,
  CreateFromTemplateResponse,
  ItemTemplate,
  CreateItemTemplateRequest,
  UpdateItemTemplateRequest,
  WorkoutSession,
  ExerciseLog,
  StartWorkoutSessionRequest,
  StartWorkoutSessionResponse,
  UpdateWorkoutSessionRequest,
  LogExerciseSetRequest,
  UpdateExerciseLogRequest,
  ExerciseHistory,
  WorkoutDayExercises,
  WorkoutSessionsResponse,
  ContactsResponse,
  AppNotification,
  CreateInvitationRequest,
  CreateInvitationResponse,
  InvitationPreview,
  AcceptInvitationResponse,
  DiscoverContactsRequest,
  DiscoverContactsResponse,
  TrainerClient,
  TrainerClientInput,
  TrainerClientDetailResponse,
  TrainerClientInvite,
  AdminUserListResponse,
  PersonaSummary,
  AdminUserDetailResponse,
  AdminUserDetail,
  AdminUserUpdate,
  TrainerInviteResult,
  ProgrammeSummary,
  ClientProgress,
  ClientSessionBreakdown,
  ProgrammeAssignmentStatus,
  CreateAppointmentRequest,
  ProgrammeImportPreview,
  ProgrammeImportResult,
} from './types';

// RootState type will be provided by the app
export interface RootState {
  auth: {
    accessToken: string | null;
    refreshToken: string | null;
  };
  [key: string]: any;
}

// API URL configuration - can be set by apps before creating store
let apiBaseUrl = 'http://localhost:5000/api';

export const setApiBaseUrl = (url: string) => {
  apiBaseUrl = url;
};

export const getApiBaseUrl = () => apiBaseUrl;

// Wrapper around fetchBaseQuery that uses the dynamic apiBaseUrl
const baseQuery: ReturnType<typeof fetchBaseQuery> = async (args, api, extraOptions) => {
  const dynamicBaseQuery = fetchBaseQuery({
    baseUrl: apiBaseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  });

  return dynamicBaseQuery(args, api, extraOptions);
};

const CREDENTIAL_URLS = ['/auth/login', '/auth/register'];

/** Sign-in / sign-up requests, whose 401 is a wrong password rather than a dead session. */
export const isCredentialCall = (args: string | { url: string }): boolean =>
  CREDENTIAL_URLS.includes(typeof args === 'string' ? args : args.url);

// Custom base query with automatic token refresh
const baseQueryWithAuth = async (
  args: string | { url: string; method?: string; body?: unknown },
  api: BaseQueryApi,
  extraOptions: Record<string, unknown>
) => {
  let result = await baseQuery(args, api, extraOptions);

  // A 401 from sign-in or sign-up means wrong credentials, not an expired session:
  // let the form show the server's message.
  if (result.error && result.error.status === 401 && isCredentialCall(args)) return result;

  // Check if the error is 401 Unauthorized
  if (result.error && result.error.status === 401) {
    // Get refresh token from state
    const state = api.getState() as RootState;
    const refreshToken = state.auth.refreshToken;

    // Don't try to refresh if we're already calling the refresh endpoint
    const isRefreshCall = typeof args === 'object' && args.url === '/auth/refresh';

    if (refreshToken && !isRefreshCall) {
      // Try to refresh the access token
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        // Store the new tokens
        const tokenResponse = refreshResult.data as { accessToken: string; refreshToken: string };
        api.dispatch({ type: 'auth/setTokens', payload: tokenResponse });

        // Retry the original request with new access token
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Refresh failed - show unauthorized modal
        api.dispatch({ type: 'auth/showUnauthorizedModal' });
      }
    } else {
      // No refresh token available or already trying to refresh - show unauthorized modal
      api.dispatch({ type: 'auth/showUnauthorizedModal' });
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithAuth,
  tagTypes: ['User', 'Task', 'Group', 'List', 'Calendar', 'Type', 'Note', 'Home', 'DailyPlan', 'WeeklyPlan', 'Completion', 'WorkoutSession', 'ExerciseLog', 'Notification', 'Invitation', 'TrainerClient', 'Programme', 'Event', 'AdminUser', 'IntegrationToken', 'Ticket', 'Ledger', 'Circle', 'Encouragement'],
  endpoints: (builder) => ({
    // Auth endpoints
    login: builder.mutation<AuthResponse, LoginCredentials>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    register: builder.mutation<AuthResponse, RegisterCredentials>({
      query: (credentials) => ({
        url: '/auth/register',
        method: 'POST',
        body: credentials,
      }),
    }),
    refreshToken: builder.mutation<TokenResponse, string>({
      query: (refreshToken) => ({
        url: '/auth/refresh',
        method: 'POST',
        body: { refreshToken },
      }),
    }),
    logout: builder.mutation<void, { refreshToken: string } | void>({
      query: (body) => ({
        url: '/auth/logout',
        method: 'POST',
        body: body ?? {},
      }),
    }),
    getMe: builder.query<{ user: User }, void>({
      query: () => '/auth/me',
      providesTags: ['User'],
    }),

    // User endpoints
    getProfile: builder.query<{ user: User }, void>({
      query: () => '/users/me',
      providesTags: ['User'],
    }),
    completeOnboarding: builder.mutation<{ user: User }, OnboardingCompletion>({
      query: (onboarding) => ({ url: '/users/me', method: 'PUT', body: { onboarding } }),
      invalidatesTags: ['User'],
    }),
    updateProfile: builder.mutation<{ user: User }, Partial<User>>({
      query: (data) => ({
        url: '/users/me',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),
    getContacts: builder.query<ContactsResponse, void>({
      query: () => '/users/contacts',
      providesTags: ['User', 'Notification'],
    }),
    searchUsers: builder.query<{ users: User[] }, string>({
      query: (email) => `/users/search?email=${encodeURIComponent(email)}`,
    }),
    requestContact: builder.mutation<{ message: string }, string>({
      query: (userId) => ({
        url: `/users/contacts/${userId}`,
        method: 'POST',
      }),
      invalidatesTags: ['User', 'Notification'],
    }),
    inviteContactByEmail: builder.mutation<
      {
        message: string;
        user?: { _id: string; name: string; email: string };
        invited?: boolean;
        emailSent?: boolean;
      },
      string
    >({
      query: (email) => ({
        url: '/users/contacts/invite',
        method: 'POST',
        body: { email },
      }),
      invalidatesTags: ['User', 'Notification'],
    }),
    removeContact: builder.mutation<{ contacts: User[] }, string>({
      query: (userId) => ({
        url: `/users/contacts/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),
    discoverContacts: builder.mutation<DiscoverContactsResponse, DiscoverContactsRequest>({
      query: (body) => ({
        url: '/users/discover',
        method: 'POST',
        body,
      }),
    }),

    // Invitations (shareable link / QR)
    createInvitation: builder.mutation<CreateInvitationResponse, CreateInvitationRequest>({
      query: (body) => ({
        url: '/invitations',
        method: 'POST',
        body,
      }),
    }),
    getInvitation: builder.query<{ invitation: InvitationPreview }, string>({
      query: (token) => `/invitations/${token}`,
      providesTags: (_result, _error, token) => [{ type: 'Invitation', id: token }],
    }),
    acceptInvitation: builder.mutation<AcceptInvitationResponse, string>({
      query: (token) => ({
        url: `/invitations/${token}/accept`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, token) => [
        { type: 'Invitation', id: token },
        { type: 'Invitation', id: 'PENDING' },
        'User',
        'Group',
        'Notification',
        'List',
      ],
    }),
    declineInvitation: builder.mutation<{ message: string; type: InvitationPreview['type'] }, string>({
      query: (token) => ({ url: `/invitations/${token}/decline`, method: 'POST' }),
      invalidatesTags: (_result, _error, token) => [
        { type: 'Invitation', id: token },
        { type: 'Invitation', id: 'PENDING' },
        'Notification',
      ],
    }),
    // Coaching invitations waiting for the signed-in user (shown on Today)
    getPendingInvitations: builder.query<{ invitations: InvitationPreview[] }, void>({
      query: () => '/invitations/pending',
      providesTags: [{ type: 'Invitation', id: 'PENDING' }],
    }),

    // Task endpoints
    // `archived: true` lists archived tasks (newest first) for the Archive page.
    getTasks: builder.query<{ tasks: Task[] }, { state?: string; type?: string; archived?: boolean } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.state) searchParams.append('state', params.state);
        if (params?.type) searchParams.append('type', params.type);
        if (params?.archived) searchParams.append('archived', 'true');
        const queryString = searchParams.toString();
        return `/tasks${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['Task'],
    }),
    getTask: builder.query<{ task: Task }, string>({
      query: (id) => `/tasks/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Task', id }],
    }),
    createTask: builder.mutation<{ task: Task }, Partial<Task>>({
      query: (task) => ({
        url: '/tasks',
        method: 'POST',
        body: task,
      }),
      invalidatesTags: ['Task'],
    }),
    updateTask: builder.mutation<{ task: Task }, { id: string; data: Partial<Task> }>({
      query: ({ id, data }) => ({
        url: `/tasks/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Task'],
    }),
    deleteTask: builder.mutation<void, string>({
      query: (id) => ({
        url: `/tasks/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Task'],
    }),
    // Soft-delete (archive) a task, e.g. a workout session. Keeps completion
    // history; pass { archived: false } to restore.
    archiveTask: builder.mutation<{ task: Task }, { id: string; archived?: boolean }>({
      query: ({ id, archived = true }) => ({
        url: `/tasks/${id}/archive`,
        method: 'PATCH',
        body: { archived },
      }),
      invalidatesTags: ['Task', 'List'],
    }),
    getExercises: builder.query<{ items: Task[] }, void>({
      query: () => '/tasks/templates/exercises',
      providesTags: ['Task'],
    }),
    createExercise: builder.mutation<
      { item: Task },
      { title: string; description?: string; muscleGroups?: string[]; equipment?: string; videoUrl?: string }
    >({
      query: (body) => ({ url: '/tasks/templates/exercises', method: 'POST', body }),
      invalidatesTags: ['Task'],
    }),
    getItemTemplates: builder.query<{ items: Task[] }, string>({
      query: (itemTypeName) => `/tasks/templates/${itemTypeName}`,
      providesTags: ['Task'],
    }),
    getChoreSuggestions: builder.query<ChoreSuggestionsResponse, void>({
      query: () => '/tasks/chore-suggestion',
      providesTags: ['Task'],
    }),

    // Group endpoints
    getGroups: builder.query<{ groups: Group[] }, void>({
      query: () => '/groups',
      providesTags: ['Group'],
    }),
    getGroup: builder.query<{ group: Group }, string>({
      query: (id) => `/groups/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Group', id }],
    }),
    createGroup: builder.mutation<{ group: Group }, Partial<Group>>({
      query: (group) => ({
        url: '/groups',
        method: 'POST',
        body: group,
      }),
      invalidatesTags: ['Group'],
    }),
    updateGroup: builder.mutation<{ group: Group }, { id: string; data: { name?: string; users?: string[]; admins?: string[]; autoAcceptAssignments?: boolean; type?: GroupType; defaultCurrency?: string } }>({
      query: ({ id, data }) => ({
        url: `/groups/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Group', id }, 'Group'],
    }),
    addGroupMember: builder.mutation<{ group: Group }, { groupId: string; userId: string }>({
      query: ({ groupId, userId }) => ({
        url: `/groups/${groupId}/users`,
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: (_result, _error, { groupId }) => [{ type: 'Group', id: groupId }, 'List'],
    }),
    removeGroupMember: builder.mutation<{ group: Group }, { groupId: string; userId: string }>({
      query: ({ groupId, userId }) => ({
        url: `/groups/${groupId}/users/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { groupId }) => [{ type: 'Group', id: groupId }, 'List'],
    }),
    getGroupLists: builder.query<{ lists: List[] }, string>({
      query: (groupId) => `/groups/${groupId}/lists`,
      providesTags: (_result, _error, groupId) => [{ type: 'Group', id: groupId }, 'List'],
    }),

    // Who's doing what across a group's lists (family lens)
    getGroupSchedule: builder.query<GroupScheduleResponse, { groupId: string } & CalendarRange>({
      query: ({ groupId, from, to }) => ({ url: `/groups/${groupId}/schedule`, params: { from, to } }),
      providesTags: ['Calendar', 'Task'],
    }),

    // Group cost-splitting ledger
    getGroupBalances: builder.query<GroupBalances, string>({
      query: (groupId) => `/groups/${groupId}/balances`,
      providesTags: (_result, _error, groupId) => [{ type: 'Ledger', id: groupId }],
    }),
    getGroupExpenses: builder.query<{ expenses: Expense[] }, string>({
      query: (groupId) => `/groups/${groupId}/expenses`,
      providesTags: (_result, _error, groupId) => [{ type: 'Ledger', id: groupId }],
    }),
    createExpense: builder.mutation<{ expense: Expense }, CreateExpenseInput>({
      query: ({ groupId, ...body }) => ({ url: `/groups/${groupId}/expenses`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { groupId }) => [{ type: 'Ledger', id: groupId }],
    }),
    voidExpense: builder.mutation<{ message: string }, { groupId: string; expenseId: string }>({
      query: ({ groupId, expenseId }) => ({ url: `/groups/${groupId}/expenses/${expenseId}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, { groupId }) => [{ type: 'Ledger', id: groupId }],
    }),
    getGroupSettlements: builder.query<{ settlements: Settlement[] }, string>({
      query: (groupId) => `/groups/${groupId}/settlements`,
      providesTags: (_result, _error, groupId) => [{ type: 'Ledger', id: groupId }],
    }),
    createSettlement: builder.mutation<{ settlement: Settlement }, CreateSettlementInput>({
      query: ({ groupId, ...body }) => ({ url: `/groups/${groupId}/settlements`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { groupId }) => [{ type: 'Ledger', id: groupId }],
    }),

    // Type endpoints
    getTypes: builder.query<{ types: TaskType[] }, void>({
      query: () => '/types',
      providesTags: ['Type'],
    }),

    // Home endpoints
    getHomeData: builder.query<{
      todoList: { _id: string; name: string; tasks: Task[] } | null;
      pinnedLists: PinnedListSummary[];
    }, void>({
      query: () => '/home',
      providesTags: ['Home', 'Task', 'List'],
    }),

    // Pinned lists endpoints (legacy - use List endpoints)
    getPinnedLists: builder.query<{ pinnedLists: Group[] }, void>({
      query: () => '/users/pinned-lists',
      providesTags: ['User'],
    }),
    pinList: builder.mutation<{ pinnedLists: Group[] }, string>({
      query: (groupId) => ({
        url: `/users/pinned-lists/${groupId}`,
        method: 'POST',
      }),
      invalidatesTags: ['User', 'Home'],
    }),
    unpinList: builder.mutation<{ pinnedLists: Group[] }, string>({
      query: (groupId) => ({
        url: `/users/pinned-lists/${groupId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User', 'Home'],
    }),

    // List endpoints
    // Past events are archived on read, so they drop out of this. `archived: true` lists the archive.
    getLists: builder.query<{ lists: List[] }, { type?: string; groupId?: string; archived?: boolean } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.type) searchParams.append('type', params.type);
        if (params?.groupId) searchParams.append('groupId', params.groupId);
        if (params?.archived) searchParams.append('archived', 'true');
        const queryString = searchParams.toString();
        return `/lists${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['List'],
    }),
    getList: builder.query<{ list: List; tasks: Task[]; noteCounts: NoteCounts }, string>({
      query: (id) => `/lists/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'List', id }, 'Task'],
    }),
    getListWithCompletion: builder.query<{
      list: List;
      tasks: Array<Task & { daysSinceCompletion: number | null; lastCompletedAt: string | null }>;
    }, string>({
      query: (id) => `/lists/${id}?includeCompletion=true`,
      providesTags: (_result, _error, id) => [{ type: 'List', id }, 'Task', 'Completion'],
    }),
    createList: builder.mutation<{ list: List }, { name: string; description?: string; type?: string; settings?: object; groupId?: string; deadline?: string | null; endsAt?: string | null; allDay?: boolean }>({
      query: (data) => ({
        url: '/lists',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['List', 'User'],
    }),
    updateList: builder.mutation<{ list: List }, { id: string; data: { name?: string; description?: string; settings?: object; groupId?: string | null; deadline?: string | null; endsAt?: string | null; allDay?: boolean } }>({
      query: ({ id, data }) => ({
        url: `/lists/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['List'],
    }),
    deleteList: builder.mutation<void, string>({
      query: (id) => ({
        url: `/lists/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['List', 'Task', 'User'],
    }),
    // Soft-delete (archive) a list, e.g. a workout programme. Keeps tasks +
    // completion history; pass { archived: false } to restore.
    archiveList: builder.mutation<{ list: List }, { id: string; archived?: boolean }>({
      query: ({ id, archived = true }) => ({
        url: `/lists/${id}/archive`,
        method: 'PATCH',
        body: { archived },
      }),
      invalidatesTags: ['List', 'Calendar', 'Home'],
    }),
    addListMember: builder.mutation<{ list: List }, { listId: string; userId: string }>({
      query: ({ listId, userId }) => ({
        url: `/lists/${listId}/members`,
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: ['List'],
    }),
    removeListMember: builder.mutation<{ list: List }, { listId: string; memberId: string }>({
      query: ({ listId, memberId }) => ({
        url: `/lists/${listId}/members/${memberId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['List'],
    }),
    resetShoppingList: builder.mutation<{ message: string; tasks: Task[] }, string>({
      query: (id) => ({
        url: `/lists/${id}/reset`,
        method: 'POST',
      }),
      invalidatesTags: ['List', 'Task', 'Home'],
    }),
    // Bug reports (docs/features/bug-reports.md)
    createTicket: builder.mutation<{ ticket: MyTicket }, CreateTicketRequest>({
      query: (body) => ({ url: '/tickets', method: 'POST', body }),
      invalidatesTags: ['Ticket'],
    }),
    getMyTickets: builder.query<{ tickets: MyTicket[] }, void>({
      query: () => '/tickets/mine',
      providesTags: ['Ticket'],
    }),
    getTickets: builder.query<{ tickets: Ticket[] }, TicketStatus | void>({
      query: (status) => (status ? `/tickets?status=${status}` : '/tickets'),
      providesTags: ['Ticket'],
    }),
    // Guest lists (docs/features/guest-lists.md)
    addEventPeople: builder.mutation<{ list: List; added: number }, { listId: string; userIds?: string[]; groupId?: string }>({
      query: ({ listId, ...body }) => ({ url: `/lists/${listId}/people`, method: 'POST', body }),
      invalidatesTags: ['List', 'Calendar'],
    }),
    removeEventPerson: builder.mutation<{ list: List }, { listId: string; userId: string }>({
      query: ({ listId, userId }) => ({ url: `/lists/${listId}/people/${userId}`, method: 'DELETE' }),
      invalidatesTags: ['List', 'Calendar'],
    }),
    setEventAdmin: builder.mutation<{ list: List }, { listId: string; userId: string; admin: boolean }>({
      query: ({ listId, userId, admin }) => ({ url: `/lists/${listId}/people/${userId}/admin`, method: 'PUT', body: { admin } }),
      invalidatesTags: ['List'],
    }),
    setEventAttendance: builder.mutation<{ list: List | null; left?: boolean }, { listId: string; status: Exclude<AttendanceStatus, 'invited'> }>({
      query: ({ listId, status }) => ({ url: `/lists/${listId}/attendance`, method: 'PUT', body: { status } }),
      invalidatesTags: ['List', 'Calendar', 'Notification'],
    }),
    createSubList: builder.mutation<{ list: List; task: Task }, CreateSubListRequest>({
      query: ({ parentId, ...body }) => ({ url: `/lists/${parentId}/sub-lists`, method: 'POST', body }),
      invalidatesTags: ['List', 'Task', 'Calendar'],
    }),
    createGuestList: builder.mutation<CreateGuestListResponse, string>({
      query: (eventListId) => ({
        url: `/lists/${eventListId}/guest-list`,
        method: 'POST',
      }),
      invalidatesTags: ['List', 'Task'],
    }),
    getIntegrationTokens: builder.query<{ tokens: IntegrationToken[] }, string>({
      query: (listId) => `/lists/${listId}/integration-tokens`,
      providesTags: (_result, _error, listId) => [{ type: 'IntegrationToken', id: listId }],
    }),
    createIntegrationToken: builder.mutation<CreatedIntegrationToken, { listId: string; name: string }>({
      query: ({ listId, name }) => ({
        url: `/lists/${listId}/integration-tokens`,
        method: 'POST',
        body: { name },
      }),
      invalidatesTags: (_result, _error, { listId }) => [{ type: 'IntegrationToken', id: listId }],
    }),
    revokeIntegrationToken: builder.mutation<{ integrationToken: IntegrationToken }, { listId: string; tokenId: string }>({
      query: ({ listId, tokenId }) => ({
        url: `/lists/${listId}/integration-tokens/${tokenId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { listId }) => [{ type: 'IntegrationToken', id: listId }],
    }),
    togglePinList: builder.mutation<{ pinned: boolean }, string>({
      query: (id) => ({
        url: `/lists/${id}/pin`,
        method: 'POST',
      }),
      invalidatesTags: ['List', 'User', 'Home'],
    }),
    getListQuotaStatus: builder.query<ListQuotaStatus, void>({
      query: () => '/lists/quota-status',
      providesTags: ['List', 'Completion'],
    }),

    // Calendar endpoint — range read of dated Lists + dated Tasks in a window.
    getCalendar: builder.query<CalendarResponse, CalendarRange>({
      query: ({ from, to }) => {
        const searchParams = new URLSearchParams({ from, to });
        return `/calendar?${searchParams.toString()}`;
      },
      providesTags: ['Calendar', 'List', 'Task'],
    }),

    // Recurring events — Tasks with `eventSchedule`; occurrences expanded on read.
    getEventOccurrences: builder.query<EventOccurrencesResponse, CalendarRange>({
      query: ({ from, to }) => `/events/occurrences?${new URLSearchParams({ from, to }).toString()}`,
      providesTags: ['Event', 'Completion', 'Task'],
    }),
    getEvent: builder.query<EventDetailResponse, string>({
      query: (id) => `/events/${id}`,
      providesTags: ['Event', 'Completion', 'Task'],
    }),
    createEvent: builder.mutation<EventDetailResponse, CreateEventRequest>({
      query: (body) => ({ url: '/events', method: 'POST', body }),
      invalidatesTags: ['Event', 'Calendar', 'List', 'Task'],
    }),
    updateEvent: builder.mutation<EventDetailResponse, UpdateEventRequest>({
      query: ({ id, ...body }) => ({ url: `/events/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Event', 'Calendar', 'List', 'Task'],
    }),
    setEventOccurrence: builder.mutation<{ occurrence: EventOccurrence | null }, SetOccurrenceRequest>({
      query: ({ id, date, ...body }) => ({ url: `/events/${id}/occurrences/${date}`, method: 'PUT', body }),
      invalidatesTags: ['Event', 'Calendar', 'DailyPlan'],
    }),
    setEventLinkedTask: builder.mutation<{ task: Task }, { id: string; taskId: string; linked: boolean }>({
      query: ({ id, ...body }) => ({ url: `/events/${id}/linked-tasks`, method: 'PUT', body }),
      invalidatesTags: ['Event', 'Task', 'List', 'DailyPlan'],
    }),
    createEventLinkedTask: builder.mutation<{ task: Task }, { id: string; title: string; effort?: number }>({
      query: ({ id, ...body }) => ({ url: `/events/${id}/linked-tasks`, method: 'POST', body }),
      invalidatesTags: ['Event', 'Task', 'List', 'DailyPlan'],
    }),

    // Daily Plan endpoints
    getTodayPlan: builder.query<{ plan: DailyPlan }, void>({
      query: () => '/daily-plan',
      providesTags: ['DailyPlan'],
    }),
    getPlanByDate: builder.query<{ plan: DailyPlan }, string>({
      query: (date) => `/daily-plan/${date}`,
      providesTags: ['DailyPlan'],
    }),
    autoPopulatePlan: builder.mutation<{ plan: DailyPlan }, { date?: string } | void>({
      query: (params) => ({
        url: '/daily-plan/auto-populate',
        method: 'POST',
        body: params || {},
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    addTaskToPlan: builder.mutation<{ plan: DailyPlan }, { taskId: string; date?: string }>({
      query: (data) => ({
        url: '/daily-plan/items',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    removeTaskFromPlan: builder.mutation<{ plan: DailyPlan }, { taskId: string; date?: string }>({
      query: ({ taskId, date }) => ({
        url: `/daily-plan/items/${taskId}${date ? `?date=${date}` : ''}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    updatePlanItemStatus: builder.mutation<{ plan: DailyPlan }, { taskId: string; status: string; notes?: string; metadata?: CompletionMetadata; date?: string }>({
      query: ({ taskId, ...data }) => ({
        url: `/daily-plan/items/${taskId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['DailyPlan', 'Task', 'Completion'],
    }),
    reorderPlanItems: builder.mutation<{ plan: DailyPlan }, { orderedTaskIds: string[]; date?: string }>({
      query: (data) => ({
        url: '/daily-plan/reorder',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    getPlanSuggestions: builder.query<{
      suggestions: Array<{
        task: Task;
        list: { _id: string; name: string; type?: string; deadline?: string | null } | null;
        daysSinceCompletion: number | null;
        daysUntilDeadline: number | null;
        lastCompletedAt: string | null;
        /** Weekly-intent progress for the task's list, when it has an active "do X ×N" intent. */
        intent?: WeeklyIntentStatus | null;
        /** Turn-taking hint for a shared chore: the member suggested to take it today. */
        suggestedOwner?: { _id: string; name: string } | null;
        /** Set when the task preps for a recurring event happening in the next week. */
        eventPrep?: EventPrep | null;
        fromWeeklyPlan?: boolean;
      }>;
    }, void>({
      query: () => '/daily-plan/suggestions',
      providesTags: ['DailyPlan', 'WeeklyPlan', 'Completion'],
    }),
    // Lead-time run-up prompts for dated lists (plan the wedding/holiday run-up).
    getRunUpPrompts: builder.query<{ prompts: RunUpPrompt[] }, void>({
      query: () => '/daily-plan/run-up',
      providesTags: ['List', 'Calendar'],
    }),
    addListToPlan: builder.mutation<
      { plan: DailyPlan; addedCount: number; totalTasks: number },
      { listId: string; date?: string }
    >({
      query: (data) => ({
        url: '/daily-plan/add-list',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    confirmPlan: builder.mutation<{ plan: DailyPlan }, { date?: string } | void>({
      query: (params) => ({
        url: '/daily-plan/confirm',
        method: 'POST',
        body: params || {},
      }),
      invalidatesTags: ['DailyPlan'],
    }),
    pushTaskDeadline: builder.mutation<
      { task: Task; message: string },
      { taskId: string; action: 'tomorrow' | 'next_week' }
    >({
      query: ({ taskId, action }) => ({
        url: `/daily-plan/tasks/${taskId}/push`,
        method: 'POST',
        body: { action },
      }),
      invalidatesTags: ['DailyPlan', 'Task'],
    }),
    closeTask: builder.mutation<{ task: Task; message: string }, string>({
      query: (taskId) => ({
        url: `/daily-plan/tasks/${taskId}/close`,
        method: 'POST',
      }),
      invalidatesTags: ['DailyPlan', 'Task'],
    }),
    searchTasksAndLists: builder.query<
      { tasks: Task[]; lists: List[] },
      string
    >({
      query: (query) => `/daily-plan/search?query=${encodeURIComponent(query)}`,
    }),
    getRollover: builder.query<{ items: RolloverItem[] }, void>({
      query: () => '/daily-plan/rollover',
      providesTags: ['DailyPlan'],
    }),
    rolloverAction: builder.mutation<
      { ok: true; action: RolloverAction },
      { taskId: string; action: RolloverAction }
    >({
      query: ({ taskId, action }) => ({
        url: `/daily-plan/rollover/${taskId}`,
        method: 'POST',
        body: { action },
      }),
      invalidatesTags: ['DailyPlan', 'WeeklyPlan', 'Task', 'Completion', 'Home'],
    }),
    dismissRolloverItem: builder.mutation<
      { ok: true; snoozedUntil: string },
      { taskId: string }
    >({
      query: ({ taskId }) => ({
        url: `/daily-plan/rollover/${taskId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['DailyPlan'],
    }),

    // Weekly Plan endpoints
    getThisWeekPlan: builder.query<{ plan: WeeklyPlan }, void>({
      query: () => '/weekly-plan',
      providesTags: ['WeeklyPlan'],
    }),
    getWeeklyPlanByDate: builder.query<{ plan: WeeklyPlan }, { date?: string }>({
      query: ({ date }) => ({
        url: '/weekly-plan/by-date',
        params: date ? { date } : {},
      }),
      providesTags: ['WeeklyPlan'],
    }),
    addTaskToWeeklyPlan: builder.mutation<{ plan: WeeklyPlan }, { taskId: string; estimatedDay?: number | null; date?: string }>({
      query: (data) => ({
        url: '/weekly-plan/items',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    removeTaskFromWeeklyPlan: builder.mutation<{ plan: WeeklyPlan }, { taskId: string }>({
      query: (data) => ({
        url: '/weekly-plan/items',
        method: 'DELETE',
        body: data,
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    updateWeeklyPlanItemStatus: builder.mutation<{ plan: WeeklyPlan }, { taskId: string; status: string }>({
      query: (data) => ({
        url: '/weekly-plan/items/status',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    updateWeeklyPlanItemEstimatedDay: builder.mutation<{ plan: WeeklyPlan }, { taskId: string; estimatedDay: number }>({
      query: (data) => ({
        url: '/weekly-plan/items/estimated-day',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    reorderWeeklyPlanItems: builder.mutation<{ plan: WeeklyPlan }, { orderedTaskIds: string[] }>({
      query: (data) => ({
        url: '/weekly-plan/reorder',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    confirmWeeklyPlan: builder.mutation<{ plan: WeeklyPlan }, void>({
      query: () => ({
        url: '/weekly-plan/confirm',
        method: 'POST',
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    getWeeklyPlanItemsForDay: builder.query<{ items: WeeklyPlan['items']; dayOfWeek: number }, { date?: string }>({
      query: ({ date }) => ({
        url: '/weekly-plan/day',
        params: date ? { date } : {},
      }),
      providesTags: ['WeeklyPlan'],
    }),
    setWeeklyIntentions: builder.mutation<{ plan: WeeklyPlan }, { intentions: WeeklyIntent[]; date?: string }>({
      query: ({ intentions, date }) => ({
        url: '/weekly-plan/intentions',
        method: 'PUT',
        body: { intentions, ...(date ? { date } : {}) },
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    setWeeklyCapacity: builder.mutation<{ plan: WeeklyPlan }, { capacity: WeeklyCapacity; date?: string }>({
      query: ({ capacity, date }) => ({
        url: '/weekly-plan/capacity',
        method: 'PUT',
        body: { capacity, ...(date ? { date } : {}) },
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    addFocusListToWeeklyPlan: builder.mutation<{ plan: WeeklyPlan }, { listId: string; date?: string }>({
      query: ({ listId, date }) => ({
        url: '/weekly-plan/focus-lists',
        method: 'POST',
        body: { listId, ...(date ? { date } : {}) },
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),
    removeFocusListFromWeeklyPlan: builder.mutation<{ plan: WeeklyPlan }, { listId: string }>({
      query: ({ listId }) => ({
        url: `/weekly-plan/focus-lists/${listId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['WeeklyPlan'],
    }),

    // Completion endpoints
    completeTask: builder.mutation<{ completion: TaskCompletion }, { taskId: string; notes?: string; metadata?: CompletionMetadata; skipped?: boolean }>({
      query: ({ taskId, ...data }) => ({
        url: `/completions/tasks/${taskId}`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Task', 'Completion', 'Home', 'DailyPlan'],
    }),
    getTaskHistory: builder.query<{ completions: TaskCompletion[]; total: number }, { taskId: string; limit?: number; offset?: number }>({
      query: ({ taskId, limit, offset }) => {
        const params = new URLSearchParams();
        if (limit) params.append('limit', limit.toString());
        if (offset) params.append('offset', offset.toString());
        const queryString = params.toString();
        return `/completions/tasks/${taskId}${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['Completion'],
    }),
    getTaskStats: builder.query<{ taskId: string; completionCount: number; skipCount: number; streak: number; recentCompletions: number }, string>({
      query: (taskId) => `/completions/tasks/${taskId}/stats`,
      providesTags: ['Completion'],
    }),
    getUserCompletionHistory: builder.query<{ completions: TaskCompletion[]; total: number }, { startDate?: string; endDate?: string; limit?: number; offset?: number } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.startDate) searchParams.append('startDate', params.startDate);
        if (params?.endDate) searchParams.append('endDate', params.endDate);
        if (params?.limit) searchParams.append('limit', params.limit.toString());
        if (params?.offset) searchParams.append('offset', params.offset.toString());
        const queryString = searchParams.toString();
        return `/completions/history${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['Completion'],
    }),
    getUserStats: builder.query<{ period: string; totalCompleted: number; totalSkipped: number; dailyStats: Array<{ _id: string; completed: number; skipped: number }> }, { period?: string } | void>({
      query: (params) => `/completions/stats${params?.period ? `?period=${params.period}` : ''}`,
      providesTags: ['Completion'],
    }),

    // List Template endpoints
    getListTemplates: builder.query<{ templates: ListTemplateSummary[] }, void>({
      query: () => '/list-templates',
    }),
    getListTemplate: builder.query<{ template: ListTemplate }, string>({
      query: (type) => `/list-templates/${type}`,
    }),
    createFromTemplate: builder.mutation<CreateFromTemplateResponse, CreateFromTemplateRequest>({
      query: (data) => ({
        url: '/list-templates/create',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['List', 'Task', 'User', 'Home'],
    }),

    // Item Template endpoints (Task Bank)
    searchItemTemplates: builder.query<
      { templates: ItemTemplate[] },
      { query?: string; category?: string; limit?: number }
    >({
      query: ({ query, category, limit }) => ({
        url: '/item-templates/search',
        params: { query, category, limit },
      }),
    }),
    getPopularItemTemplates: builder.query<
      { templates: ItemTemplate[] },
      { category?: string; limit?: number }
    >({
      query: ({ category, limit }) => ({
        url: '/item-templates/popular',
        params: { category, limit },
      }),
    }),
    getItemTemplatesByCategory: builder.query<
      { categories: Record<string, ItemTemplate[]> },
      void
    >({
      query: () => '/item-templates/by-category',
    }),
    getItemTemplate: builder.query<{ template: ItemTemplate }, string>({
      query: (id) => `/item-templates/${id}`,
    }),
    createItemTemplate: builder.mutation<
      { template: ItemTemplate },
      CreateItemTemplateRequest
    >({
      query: (data) => ({
        url: '/item-templates',
        method: 'POST',
        body: data,
      }),
    }),
    updateItemTemplate: builder.mutation<
      { template: ItemTemplate },
      { id: string; data: UpdateItemTemplateRequest }
    >({
      query: ({ id, data }) => ({
        url: `/item-templates/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),
    deleteItemTemplate: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/item-templates/${id}`,
        method: 'DELETE',
      }),
    }),

    // Notifications
    getNotifications: builder.query<
      {
        notifications: AppNotification[];
        pagination: { total: number; limit: number; skip: number; hasMore: boolean };
        unreadCount: number;
      },
      { limit?: number; skip?: number; unreadOnly?: boolean }
    >({
      query: ({ limit = 50, skip = 0, unreadOnly = false }) => ({
        url: '/notifications',
        params: { limit, skip, unreadOnly },
      }),
      providesTags: ['Notification'],
    }),
    getUnreadNotificationCount: builder.query<{ count: number }, void>({
      query: () => '/notifications/unread-count',
      providesTags: ['Notification'],
    }),
    markNotificationAsRead: builder.mutation<{ notification: any; unreadCount: number }, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/read`,
        method: 'PUT',
      }),
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsAsRead: builder.mutation<{ message: string; unreadCount: number }, void>({
      query: () => ({
        url: '/notifications/read-all',
        method: 'PUT',
      }),
      invalidatesTags: ['Notification'],
    }),
    deleteNotification: builder.mutation<{ message: string; unreadCount: number }, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Notification'],
    }),
    acceptGroupInvitation: builder.mutation<
      { message: string; notification: any; group: any; unreadCount: number },
      string
    >({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/accept-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification', 'Group'],
    }),
    declineGroupInvitation: builder.mutation<{ message: string; notification: any; unreadCount: number }, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/decline-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification'],
    }),
    acceptTaskAssignment: builder.mutation<{ task: Task }, string>({
      query: (taskId) => ({
        url: `/tasks/${taskId}/accept-assignment`,
        method: 'PUT',
      }),
      invalidatesTags: ['Task', 'Notification'],
    }),
    declineTaskAssignment: builder.mutation<{ message: string }, string>({
      query: (taskId) => ({
        url: `/tasks/${taskId}/decline-assignment`,
        method: 'PUT',
      }),
      invalidatesTags: ['Task', 'Notification'],
    }),
    acceptListInvitation: builder.mutation<{ message: string; unreadCount: number }, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/accept-list-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification', 'List'],
    }),
    declineListInvitation: builder.mutation<{ message: string; unreadCount: number }, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/decline-list-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification', 'List'],
    }),
    acceptContactInvitation: builder.mutation<
      { message: string; notification: any; unreadCount: number },
      string
    >({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/accept-contact-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification', 'User'],
    }),
    declineContactInvitation: builder.mutation<
      { message: string; notification: any; unreadCount: number },
      string
    >({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/decline-contact-invitation`,
        method: 'POST',
      }),
      invalidatesTags: ['Notification'],
    }),
    registerPushToken: builder.mutation<{ message: string; token: string }, { token: string; platform: string }>({
      query: (data) => ({
        url: '/notifications/push-token',
        method: 'POST',
        body: data,
      }),
    }),
    unregisterPushToken: builder.mutation<{ message: string }, { token: string }>({
      query: (data) => ({
        url: '/notifications/push-token',
        method: 'DELETE',
        body: data,
      }),
    }),
    getNotificationPreferences: builder.query<{ preferences: any }, void>({
      query: () => '/notifications/preferences',
    }),
    updateNotificationPreferences: builder.mutation<{ message: string; preferences: any }, { preferences: any }>({
      query: (data) => ({
        url: '/notifications/preferences',
        method: 'PUT',
        body: data,
      }),
    }),

    // Workout Sessions
    startWorkoutSession: builder.mutation<StartWorkoutSessionResponse, StartWorkoutSessionRequest>({
      query: (data) => ({
        url: '/workouts/sessions',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['WorkoutSession'],
    }),
    getWorkoutSession: builder.query<{ session: WorkoutSession }, string>({
      query: (sessionId) => `/workouts/sessions/${sessionId}`,
      providesTags: (result, error, id) => [{ type: 'WorkoutSession', id }],
    }),
    getWorkoutSessionBreakdown: builder.query<ClientSessionBreakdown, string>({
      query: (sessionId) => `/workouts/sessions/${sessionId}/breakdown`,
      providesTags: (result, error, id) => [{ type: 'WorkoutSession', id }],
    }),
    getWorkoutSessions: builder.query<WorkoutSessionsResponse, {
      workoutDayId?: string;
      phaseId?: string;
      status?: string;
      limit?: number;
      offset?: number;
    }>({
      query: (params) => ({
        url: '/workouts/sessions',
        params,
      }),
      providesTags: ['WorkoutSession'],
    }),
    updateWorkoutSession: builder.mutation<{ session: WorkoutSession }, { sessionId: string; data: UpdateWorkoutSessionRequest }>({
      query: ({ sessionId, data }) => ({
        url: `/workouts/sessions/${sessionId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { sessionId }) => [
        { type: 'WorkoutSession', id: sessionId },
        'WorkoutSession',
      ],
    }),

    // Exercise Logging
    getOrCreateExerciseLog: builder.mutation<
      { log: ExerciseLog },
      { sessionId: string; exerciseId: string; substitutedExerciseId?: string | null }
    >({
      query: ({ sessionId, exerciseId, substitutedExerciseId }) => ({
        url: `/workouts/sessions/${sessionId}/exercises/${exerciseId}/log`,
        method: 'POST',
        // Only send the key when the caller has an opinion — `null` explicitly
        // clears a prior substitution (e.g. the user reverted the swap).
        body: substitutedExerciseId !== undefined ? { substitutedExerciseId } : undefined,
      }),
      invalidatesTags: ['ExerciseLog'],
    }),
    logExerciseSet: builder.mutation<{ log: ExerciseLog }, { logId: string; data: LogExerciseSetRequest }>({
      query: ({ logId, data }) => ({
        url: `/workouts/exercise-logs/${logId}/sets`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { logId }) => [
        { type: 'ExerciseLog', id: logId },
        'ExerciseLog',
        'WorkoutSession',
      ],
    }),
    updateExerciseSet: builder.mutation<{ log: ExerciseLog }, { logId: string; setNumber: number; data: Partial<LogExerciseSetRequest> }>({
      query: ({ logId, setNumber, data }) => ({
        url: `/workouts/exercise-logs/${logId}/sets/${setNumber}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { logId }) => [
        { type: 'ExerciseLog', id: logId },
        'ExerciseLog',
      ],
    }),
    updateExerciseLog: builder.mutation<{ log: ExerciseLog }, { logId: string; data: UpdateExerciseLogRequest }>({
      query: ({ logId, data }) => ({
        url: `/workouts/exercise-logs/${logId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { logId }) => [
        { type: 'ExerciseLog', id: logId },
        'ExerciseLog',
        'WorkoutSession',
      ],
    }),

    // Exercise History & Analytics
    getExerciseHistory: builder.query<{ history: ExerciseLog[] }, { exerciseId: string; limit?: number }>({
      query: ({ exerciseId, limit = 10 }) => ({
        url: `/workouts/exercises/${exerciseId}/history`,
        params: { limit },
      }),
      providesTags: (result, error, { exerciseId }) => [{ type: 'ExerciseLog', id: exerciseId }],
    }),
    getPersonalBest: builder.query<{ personalBest: any }, { exerciseId: string; metric?: string }>({
      query: ({ exerciseId, metric = 'weight' }) => ({
        url: `/workouts/exercises/${exerciseId}/personal-best`,
        params: { metric },
      }),
      providesTags: (result, error, { exerciseId }) => [{ type: 'ExerciseLog', id: exerciseId }],
    }),
    getExerciseDetails: builder.query<ExerciseHistory, string>({
      query: (exerciseId) => `/workouts/exercises/${exerciseId}/details`,
      providesTags: (result, error, id) => [{ type: 'ExerciseLog', id }],
    }),
    getWorkoutDayExercises: builder.query<WorkoutDayExercises, string>({
      query: (workoutDayId) => `/workouts/workout-days/${workoutDayId}/exercises`,
      providesTags: (result, error, id) => [{ type: 'Task', id }],
    }),

    // Admin panel (docs/features/admin-panel.md) — server enforces User.isAdmin
    getAdminUsers: builder.query<AdminUserListResponse, { search?: string; page?: number }>({
      query: ({ search, page = 1 }) => ({ url: '/admin/users', params: { page, ...(search ? { search } : {}) } }),
      providesTags: [{ type: 'AdminUser', id: 'LIST' }],
    }),
    getAdminUser: builder.query<AdminUserDetailResponse, string>({
      query: (userId) => `/admin/users/${userId}`,
      providesTags: (_result, _error, userId) => [{ type: 'AdminUser', id: userId }],
    }),
    updateAdminUser: builder.mutation<{ user: AdminUserDetail }, { userId: string; data: AdminUserUpdate }>({
      query: ({ userId, data }) => ({ url: `/admin/users/${userId}`, method: 'PATCH', body: data }),
      invalidatesTags: (_result, _error, { userId }) => [
        { type: 'AdminUser', id: userId },
        { type: 'AdminUser', id: 'LIST' },
      ],
    }),

    // Admin "view as persona" (docs/development/personas.md#impersonation). Not cached
    // under a tag: the store resets the whole cache whenever the signed-in account changes.
    getPersonas: builder.query<{ personas: PersonaSummary[] }, void>({
      query: () => '/impersonation/personas',
    }),
    impersonatePersona: builder.mutation<AuthResponse, string>({
      query: (userId) => ({ url: `/impersonation/personas/${userId}`, method: 'POST' }),
    }),

    // Trainer portal (docs/features/trainer-portal.md)
    getTrainerClients: builder.query<{ clients: TrainerClient[] }, { includeArchived?: boolean } | void>({
      query: (params) => ({
        url: '/trainer/clients',
        params: params?.includeArchived ? { includeArchived: 'true' } : undefined,
      }),
      providesTags: ['TrainerClient'],
    }),
    getTrainerClient: builder.query<TrainerClientDetailResponse, string>({
      query: (clientId) => `/trainer/clients/${clientId}`,
      providesTags: (result, error, id) => [{ type: 'TrainerClient', id }],
    }),
    createTrainerClient: builder.mutation<
      { client: TrainerClient; inviteUrl: string | null; emailSent: boolean },
      TrainerClientInput
    >({
      query: (body) => ({ url: '/trainer/clients', method: 'POST', body }),
      invalidatesTags: ['TrainerClient'],
    }),
    updateTrainerClient: builder.mutation<{ client: TrainerClient }, { clientId: string; data: TrainerClientInput }>({
      query: ({ clientId, data }) => ({ url: `/trainer/clients/${clientId}`, method: 'PATCH', body: data }),
      invalidatesTags: ['TrainerClient'],
    }),
    resendClientInvite: builder.mutation<TrainerInviteResult, string>({
      query: (clientId) => ({ url: `/trainer/clients/${clientId}/invite`, method: 'POST' }),
      invalidatesTags: ['TrainerClient'],
    }),
    revokeClientInvite: builder.mutation<{ invite: TrainerClientInvite | null }, string>({
      query: (clientId) => ({ url: `/trainer/clients/${clientId}/invite`, method: 'DELETE' }),
      invalidatesTags: ['TrainerClient'],
    }),
    archiveTrainerClient: builder.mutation<{ client: TrainerClient }, string>({
      query: (clientId) => ({ url: `/trainer/clients/${clientId}`, method: 'DELETE' }),
      invalidatesTags: ['TrainerClient'],
    }),
    assignProgramme: builder.mutation<{ list: List }, { clientId: string; programmeId: string }>({
      query: ({ clientId, programmeId }) => ({
        url: `/trainer/clients/${clientId}/programmes`,
        method: 'POST',
        body: { programmeId },
      }),
      invalidatesTags: ['TrainerClient', 'Programme', 'List'],
    }),
    setClientProgrammeStatus: builder.mutation<
      { list: List },
      { clientId: string; listId: string; status: ProgrammeAssignmentStatus }
    >({
      query: ({ clientId, listId, status }) => ({
        url: `/trainer/clients/${clientId}/programmes/${listId}`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['TrainerClient'],
    }),
    getClientSession: builder.query<ClientSessionBreakdown, { clientId: string; sessionId: string }>({
      query: ({ clientId, sessionId }) => `/trainer/clients/${clientId}/sessions/${sessionId}`,
      providesTags: (result, error, { sessionId }) => [{ type: 'TrainerClient', id: `session-${sessionId}` }],
    }),
    getClientProgress: builder.query<ClientProgress, { clientId: string; weeks?: number }>({
      query: ({ clientId, weeks = 12 }) => ({ url: `/trainer/clients/${clientId}/progress`, params: { weeks } }),
      providesTags: (result, error, { clientId }) => [{ type: 'TrainerClient', id: `progress-${clientId}` }],
    }),
    getClientAppointments: builder.query<{ appointments: Task[] }, string>({
      query: (clientId) => `/trainer/clients/${clientId}/appointments`,
      providesTags: ['Calendar'],
    }),
    createAppointment: builder.mutation<{ appointment: Task }, CreateAppointmentRequest>({
      query: ({ clientId, ...body }) => ({ url: `/trainer/clients/${clientId}/appointments`, method: 'POST', body }),
      invalidatesTags: ['Calendar', 'DailyPlan', 'TrainerClient'],
    }),
    deleteAppointment: builder.mutation<{ message: string }, string>({
      query: (taskId) => ({ url: `/trainer/appointments/${taskId}`, method: 'DELETE' }),
      invalidatesTags: ['Calendar', 'DailyPlan', 'TrainerClient'],
    }),
    getProgrammes: builder.query<{ programmes: ProgrammeSummary[] }, void>({
      query: () => '/programmes',
      providesTags: ['Programme', 'List'],
    }),
    previewProgrammeImport: builder.mutation<ProgrammeImportPreview, FormData>({
      query: (body) => ({ url: '/programmes/import?dryRun=true', method: 'POST', body }),
    }),
    importProgramme: builder.mutation<ProgrammeImportResult, FormData>({
      query: (body) => ({ url: '/programmes/import', method: 'POST', body }),
      invalidatesTags: ['Programme', 'List', 'Task'],
    }),
    getNotes: builder.query<{ notes: Note[] }, NoteQuery>({
      query: (params) => ({ url: '/notes', params }),
      providesTags: ['Note'],
    }),
    createNote: builder.mutation<{ note: Note }, CreateNoteRequest>({
      query: (body) => ({ url: '/notes', method: 'POST', body }),
      invalidatesTags: (result) => ['Note', ...(result ? [{ type: 'List' as const, id: result.note.list }] : [])],
    }),
    updateNote: builder.mutation<{ note: Note }, UpdateNoteRequest>({
      query: ({ id, ...body }) => ({ url: `/notes/${id}`, method: 'PATCH', body }),
      invalidatesTags: (result) => ['Note', ...(result ? [{ type: 'List' as const, id: result.note.list }] : [])],
    }),
    deleteNote: builder.mutation<{ message: string }, Pick<Note, '_id' | 'list'>>({
      query: ({ _id }) => ({ url: `/notes/${_id}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, { list }) => ['Note', { type: 'List', id: list }],
    }),

    // Circle (docs/features/circle.md)
    getCircle: builder.query<CircleResponse, { date: string }>({
      query: (params) => ({ url: '/circle', params }),
      providesTags: ['Circle'],
    }),
    createCircleShare: builder.mutation<{ share: CircleShareSummary }, CreateCircleShareRequest>({
      query: (body) => ({ url: '/circle/shares', method: 'POST', body }),
      invalidatesTags: ['Circle'],
    }),
    updateCircleShare: builder.mutation<{ share: CircleShareSummary }, UpdateCircleShareRequest>({
      query: ({ id, ...body }) => ({ url: `/circle/shares/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Circle'],
    }),
    deleteCircleShare: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/circle/shares/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Circle'],
    }),
    setCircleFollowStatus: builder.mutation<{ follow: { _id: string; status: CircleFollowStatus } }, { id: string; action: 'accept' | 'decline' | 'mute' }>({
      query: ({ id, action }) => ({ url: `/circle/follows/${id}/${action}`, method: 'POST' }),
      invalidatesTags: ['Circle', 'Notification'],
    }),
    getPersonDay: builder.query<PersonDayResponse, { userId: string; date: string }>({
      query: ({ userId, date }) => ({ url: `/circle/people/${userId}/day`, params: { date } }),
      providesTags: ['Circle'],
    }),
    updateCirclePreferences: builder.mutation<{ preferences: CirclePreferences }, CirclePreferences>({
      query: (body) => ({ url: '/circle/preferences', method: 'PATCH', body }),
      invalidatesTags: ['Circle'],
    }),
    getEncouragements: builder.query<{ encouragements: Encouragement[] }, { day: string }>({
      query: (params) => ({ url: '/encouragements', params }),
      providesTags: ['Encouragement'],
    }),
    sendEncouragement: builder.mutation<SendEncouragementResponse, SendEncouragementRequest>({
      query: (body) => ({ url: '/encouragements', method: 'POST', body }),
      invalidatesTags: ['Circle'],
    }),
    markEncouragementSeen: builder.mutation<{ encouragement: Encouragement }, string>({
      query: (id) => ({ url: `/encouragements/${id}/seen`, method: 'PATCH' }),
      invalidatesTags: ['Encouragement'],
    }),
  }),
});

export const {
  // Auth
  useLoginMutation,
  useRegisterMutation,
  useRefreshTokenMutation,
  useLogoutMutation,
  useGetMeQuery,
  // User
  useGetProfileQuery,
  useUpdateProfileMutation,
  useCompleteOnboardingMutation,
  useGetContactsQuery,
  useSearchUsersQuery,
  useRequestContactMutation,
  useInviteContactByEmailMutation,
  useRemoveContactMutation,
  useDiscoverContactsMutation,
  // Invitations
  useCreateInvitationMutation,
  useGetInvitationQuery,
  useAcceptInvitationMutation,
  useDeclineInvitationMutation,
  useGetPendingInvitationsQuery,
  // Tasks
  useGetTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useArchiveTaskMutation,
  useGetExercisesQuery,
  useCreateExerciseMutation,
  useGetItemTemplatesQuery,
  useGetChoreSuggestionsQuery,
  // Groups
  useGetGroupsQuery,
  useGetGroupQuery,
  useCreateGroupMutation,
  useUpdateGroupMutation,
  useAddGroupMemberMutation,
  useRemoveGroupMemberMutation,
  useGetGroupListsQuery,
  useGetGroupScheduleQuery,
  useGetGroupBalancesQuery,
  useGetGroupExpensesQuery,
  useCreateExpenseMutation,
  useVoidExpenseMutation,
  useGetGroupSettlementsQuery,
  useCreateSettlementMutation,
  // Types
  useGetTypesQuery,
  // Home
  useGetHomeDataQuery,
  // Pinned lists (legacy)
  useGetPinnedListsQuery,
  usePinListMutation,
  useUnpinListMutation,
  // Lists (new)
  useGetListsQuery,
  useGetListQuery,
  useGetListWithCompletionQuery,
  useCreateListMutation,
  useUpdateListMutation,
  useDeleteListMutation,
  useArchiveListMutation,
  useAddListMemberMutation,
  useRemoveListMemberMutation,
  useResetShoppingListMutation,
  useTogglePinListMutation,
  useCreateGuestListMutation,
  useAddEventPeopleMutation,
  useRemoveEventPersonMutation,
  useSetEventAdminMutation,
  useSetEventAttendanceMutation,
  useCreateSubListMutation,
  useCreateTicketMutation,
  useGetMyTicketsQuery,
  useGetTicketsQuery,
  useGetIntegrationTokensQuery,
  useCreateIntegrationTokenMutation,
  useRevokeIntegrationTokenMutation,
  useGetListQuotaStatusQuery,
  // Calendar
  useGetCalendarQuery,
  // Recurring events
  useGetEventOccurrencesQuery,
  useGetEventQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useSetEventOccurrenceMutation,
  useSetEventLinkedTaskMutation,
  useCreateEventLinkedTaskMutation,
  // Daily Plan
  useGetTodayPlanQuery,
  useGetPlanByDateQuery,
  useAutoPopulatePlanMutation,
  useAddTaskToPlanMutation,
  useRemoveTaskFromPlanMutation,
  useUpdatePlanItemStatusMutation,
  useReorderPlanItemsMutation,
  useGetPlanSuggestionsQuery,
  useGetRunUpPromptsQuery,
  useAddListToPlanMutation,
  useConfirmPlanMutation,
  usePushTaskDeadlineMutation,
  useCloseTaskMutation,
  useSearchTasksAndListsQuery,
  useGetRolloverQuery,
  useRolloverActionMutation,
  useDismissRolloverItemMutation,
  // Weekly Plan
  useGetThisWeekPlanQuery,
  useGetWeeklyPlanByDateQuery,
  useAddTaskToWeeklyPlanMutation,
  useRemoveTaskFromWeeklyPlanMutation,
  useUpdateWeeklyPlanItemStatusMutation,
  useUpdateWeeklyPlanItemEstimatedDayMutation,
  useReorderWeeklyPlanItemsMutation,
  useConfirmWeeklyPlanMutation,
  useGetWeeklyPlanItemsForDayQuery,
  useSetWeeklyIntentionsMutation,
  useSetWeeklyCapacityMutation,
  useAddFocusListToWeeklyPlanMutation,
  useRemoveFocusListFromWeeklyPlanMutation,
  // Completions
  useCompleteTaskMutation,
  useGetTaskHistoryQuery,
  useGetTaskStatsQuery,
  useGetUserCompletionHistoryQuery,
  useGetUserStatsQuery,
  // List Templates
  useGetListTemplatesQuery,
  useGetListTemplateQuery,
  useCreateFromTemplateMutation,
  // Item Templates (Task Bank)
  useSearchItemTemplatesQuery,
  useGetPopularItemTemplatesQuery,
  useGetItemTemplatesByCategoryQuery,
  useGetItemTemplateQuery,
  useCreateItemTemplateMutation,
  useUpdateItemTemplateMutation,
  useDeleteItemTemplateMutation,
  // Notifications
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
  useDeleteNotificationMutation,
  useAcceptGroupInvitationMutation,
  useDeclineGroupInvitationMutation,
  useAcceptTaskAssignmentMutation,
  useDeclineTaskAssignmentMutation,
  useAcceptListInvitationMutation,
  useDeclineListInvitationMutation,
  useAcceptContactInvitationMutation,
  useDeclineContactInvitationMutation,
  useRegisterPushTokenMutation,
  useUnregisterPushTokenMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  // Workout Sessions
  useStartWorkoutSessionMutation,
  useGetWorkoutSessionQuery,
  useGetWorkoutSessionBreakdownQuery,
  useGetWorkoutSessionsQuery,
  useUpdateWorkoutSessionMutation,
  // Exercise Logging
  useGetOrCreateExerciseLogMutation,
  useLogExerciseSetMutation,
  useUpdateExerciseSetMutation,
  useUpdateExerciseLogMutation,
  // Exercise History & Analytics
  useGetExerciseHistoryQuery,
  useGetPersonalBestQuery,
  useGetExerciseDetailsQuery,
  useGetWorkoutDayExercisesQuery,
  useLazyGetWorkoutDayExercisesQuery,
  // Trainer portal
  useGetTrainerClientsQuery,
  useGetTrainerClientQuery,
  useCreateTrainerClientMutation,
  useUpdateTrainerClientMutation,
  useArchiveTrainerClientMutation,
  useResendClientInviteMutation,
  useGetAdminUsersQuery,
  useGetAdminUserQuery,
  useUpdateAdminUserMutation,
  useGetPersonasQuery,
  useImpersonatePersonaMutation,
  useRevokeClientInviteMutation,
  useAssignProgrammeMutation,
  useGetClientProgressQuery,
  useSetClientProgrammeStatusMutation,
  useGetClientSessionQuery,
  useGetClientAppointmentsQuery,
  useCreateAppointmentMutation,
  useDeleteAppointmentMutation,
  useGetProgrammesQuery,
  usePreviewProgrammeImportMutation,
  useImportProgrammeMutation,
  useGetNotesQuery,
  useCreateNoteMutation,
  useUpdateNoteMutation,
  useDeleteNoteMutation,
  useGetCircleQuery,
  useCreateCircleShareMutation,
  useUpdateCircleShareMutation,
  useDeleteCircleShareMutation,
  useSetCircleFollowStatusMutation,
  useGetPersonDayQuery,
  useUpdateCirclePreferencesMutation,
  useGetEncouragementsQuery,
  useSendEncouragementMutation,
  useMarkEncouragementSeenMutation,
} = api;
