// Notification types
export type NotificationType =
  | 'daily_plan_reminder'
  | 'weekly_plan_reminder'
  | 'weekend_plan_reminder'
  | 'task_assigned'
  | 'task_assignment_declined'
  | 'task_completed'
  | 'task_status_changed'
  | 'group_invitation'
  | 'group_added'
  | 'list_shared'
  | 'list_activity_digest'
  | 'contact_invitation'
  | 'programme_assigned'
  | 'trainer_invitation'
  | 'circle_invitation'
  | 'cheer_received'
  | 'plan_note_received'
  | 'nudge_received'
  | 'circle_celebration'
  | 'circle_recap';

export type NotificationActionType =
  | 'accept_group_invitation'
  | 'accept_contact_invitation'
  | 'accept_task_assignment'
  | 'accept_list_invitation'
  | 'view_task'
  | 'view_list'
  | 'view_invitation'
  | 'create_plan'
  | 'view_circle'
  | 'none';

/** Invitation payload carried by invitation-style notifications. */
export interface NotificationInvitation {
  groupId?: string;
  taskId?: string;
  listId?: string;
  invitedBy?: User | string;
  status?: 'pending' | 'accepted' | 'declined';
}

/** A user-facing notification as returned by the notifications API. */
export interface AppNotification {
  _id: string;
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  /** Contextual payload, e.g. taskId, groupId, listId, reminderTime, targetDate. */
  data?: Record<string, unknown>;
  read: boolean;
  actionRequired?: boolean;
  actionType?: NotificationActionType;
  invitation?: NotificationInvitation;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** Accept / decline for a notification that awaits a response. */
export interface PendingNotificationActions {
  onAccept: () => void;
  onDecline: () => void;
  isAccepting: boolean;
  isDeclining: boolean;
}

/** The dialogs a client lends `useNotificationActions`. */
export interface NotificationActionsUi {
  /** Resolves true when the person confirms the decline. */
  confirmDecline: (title: string, message: string) => Promise<boolean>;
  onError: (message: string) => void;
}

interface NotifChannel {
  inApp: boolean;
  push: boolean;
  email?: boolean;
}

export interface NotificationPreferences {
  dailyPlanReminder: { enabled: boolean; time: 'morning' | 'evening' };
  weeklyPlanReminder: { enabled: boolean; time: 'sunday_evening' | 'monday_morning' };
  weekendPlanReminder: { enabled: boolean };
  taskAssigned: NotifChannel;
  taskCompleted: NotifChannel;
  taskStatusChanged: NotifChannel;
  groupInvitation: NotifChannel;
  groupAdded: NotifChannel;
  contactInvitation: NotifChannel;
  listShared: NotifChannel;
  sharedListActivity: { inApp: boolean; push: boolean };
  circleInvitation?: { inApp: boolean; push: boolean };
  cheerReceived?: { inApp: boolean; push: boolean };
  planNoteReceived?: { inApp: boolean; push: boolean };
  nudgeReceived?: { inApp: boolean; push: boolean };
  circleCelebration?: { inApp: boolean; push: boolean };
  circleRecap?: { inApp: boolean; push: boolean };
}

// Contact request shape returned by GET /users/contacts
export interface ContactRequest {
  notificationId: string;
  user: Pick<User, '_id' | 'name' | 'email' | 'image_url'>;
  sentAt?: string;
  receivedAt?: string;
}

export interface ContactsResponse {
  contacts: User[];
  sentRequests: ContactRequest[];
  receivedRequests: ContactRequest[];
}

// Token-based invitations (shareable link / QR / email) — can target people who
// have not signed up yet, redeemed via link or at signup.
export type InvitationType = 'contact' | 'group' | 'trainer';
export type InvitationChannel = 'link' | 'email' | 'qr' | 'in_app';

export interface CreateInvitationRequest {
  type: InvitationType;
  groupId?: string;
  email?: string;
  phone?: string;
  channel?: InvitationChannel;
}

export interface CreateInvitationResponse {
  invitation: {
    _id: string;
    token: string;
    type: InvitationType;
    status: string;
    expiresAt: string;
  };
  deepLink: string;
  webUrl: string;
}

// Public preview shown before sign-in / acceptance
export interface InvitationPreview {
  token: string;
  type: InvitationType;
  status: string;
  expired: boolean;
  invitedBy: { name: string; image_url?: string } | null;
  group: { name: string; type?: string } | null;
}

export interface AcceptInvitationResponse {
  message: string;
  type: InvitationType;
  groupId?: string;
  /** Set for trainer invitations: the coaching relationship now linked. */
  trainerClientId?: string;
  invitedBy: string;
}

// Contact discovery — client hashes phone-book identifiers (SHA-256 of the
// normalised email/phone) and asks which map to registered users. Raw contacts
// never leave the device.
export interface DiscoverContactsRequest {
  emailHashes?: string[];
  phoneHashes?: string[];
}

export interface DiscoveredContactMatch {
  /** The email or phone hash that matched, so the client can map it to a local contact. */
  hash: string;
  user: { _id: string; name: string; email: string; image_url?: string };
}

export interface DiscoverContactsResponse {
  matches: DiscoveredContactMatch[];
}

// User types
export interface UserPreferences {
  weightUnit?: 'kg' | 'lbs'; // Default: kg
  theme?: 'light' | 'dark'; // For future use
  language?: string; // For future use
}

export type UserRole = 'member' | 'coach';

/** What a new user wants Shelf for; picked in the welcome wizard. */
export type OnboardingUseCase = 'training' | 'household' | 'shopping' | 'tasks';

/** Welcome wizard state. `pending` is true only for accounts created after the wizard shipped. */
export interface UserOnboarding {
  pending?: boolean;
  completedAt?: string | null;
  useCases?: OnboardingUseCase[];
}

/** Body of `PUT /users/me` `{ onboarding }` when the wizard is finished or skipped. */
export interface OnboardingCompletion {
  completed: true;
  useCases: OnboardingUseCase[];
}

/** Daily plan reminder choice in the welcome wizard. */
export type PlanReminderChoice = 'morning' | 'evening' | 'off';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  verified_email: boolean;
  verified_phone: boolean;
  image_url?: string;
  role?: UserRole;
  /** Back-office staff; granted only via the setAdmin CLI script. */
  isAdmin?: boolean;
  /** Seeded demo account (docs/development/personas.md); admins can view the app as it. */
  isPersona?: boolean;
  disabledAt?: string | null;
  subscription?: UserSubscription;
  onboarding?: UserOnboarding;
  groups: Group[] | string[];
  lists: List[] | string[];
  contacts: User[] | string[];
  pinnedLists: List[] | string[];
  defaultShoppingList?: List | string;
  preferences?: UserPreferences;
  lastActive?: string;
  createdAt: string;
  updatedAt: string;
}

// List types (replaces Group for new architecture)
export type ListType = 'standard' | 'shopping' | 'workout' | 'learning' | 'project' | 'event' | 'household' | 'hobby' | 'guests';

export type CompletionBehavior = 'remove_daily' | 'keep_visible' | 'reset';

export interface ListSettings {
  allowMemberAdd: boolean;
  autoResetOnComplete: boolean;
  trackHistory: boolean;
  defaultRecurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  completionBehavior: CompletionBehavior;
  /** Per-week completion target. 0 = no quota. */
  weeklyQuota?: number;
  workout?: {
    /**
     * `programme` = an explicitly-created multi-session programme (never
     * auto-opened even with one session). Absent/`session` = a standalone
     * session container (a workout List holding a single session), which the
     * phase screen opens straight to the session.
     */
    kind?: 'programme' | 'session';
    showRestTimers?: boolean;
    showTempo?: boolean;
    showRPE?: boolean;
    autoAdvanceOnSetComplete?: boolean;
    playRestEndSound?: boolean;
    defaultWeightUnit?: 'kg' | 'lbs';
  };
}

export interface ListQuotaStatusItem {
  list: { _id: string; name: string; type: ListType; color?: number };
  quota: number;
  completedThisWeek: number;
  remaining: number;
}

export interface ListQuotaStatus {
  weekStart: string;
  weekEnd: string;
  items: ListQuotaStatusItem[];
}

export interface ListItem {
  task: Task | string;
  instruction?: string;
  order: number;
  addedAt: string;
}

export interface List {
  _id: string;
  name: string;
  /** Optional note shown under the header on the list's page ('' = none). */
  description?: string;
  type: ListType;
  color?: number;
  owner: User | string;
  members: User[] | string[];
  admins: User[] | string[];
  settings: ListSettings;
  isDefault: boolean;
  /** The group the list is shared with; `GET /lists/:id` populates its name. */
  group?: Group | string;
  items?: ListItem[];
  taskCount?: number;
  incompleteCount?: number;
  /** Optional date the list is working toward (event start, project deadline). */
  deadline?: string | null;
  /** Optional end of an event (a trip Sat–Mon, a party 19:00–23:00). */
  endsAt?: string | null;
  /**
   * For `type: 'event'` lists: whether `deadline` is an all-day event (true) or
   * carries a time-of-day (false). Ignored for other list types.
   */
  allDay?: boolean;
  /** For `type: 'event'` lists: each invited person's reply (see docs/features/events.md). */
  attendance?: EventAttendance[];
  /**
   * The list this one was created inside (an event's shopping list or guest list,
   * a project's packing list). Such lists show on the parent, not in the Lists tab.
   */
  parentList?: string | null;
  /** `GET /lists` only: ids of your lists with a row that opens this one. */
  openedFrom?: string[];
  /** Set when the list is soft-deleted (archived); hidden from queries. */
  archivedAt?: string | null;
  /** Set on a trainer's per-client programme copy (see trainer-portal.md). */
  assignment?: ProgrammeAssignment | null;
  createdAt: string;
  updatedAt: string;
}

/** An event person's reply. `invited` = not answered yet. */
export type AttendanceStatus = 'invited' | 'going' | 'maybe' | 'declined';

export interface EventAttendance {
  user: User | string;
  status: AttendanceStatus;
  respondedAt?: string | null;
}

/** Types a list made inside another list can have (POST /lists/:id/sub-lists). */
export type SubListType = Exclude<ListType, 'guests' | 'workout' | 'learning'>;

export interface CreateSubListRequest {
  /** The list it's made inside (an event, a project…). */
  parentId: string;
  name: string;
  description?: string;
  type?: SubListType;
  /** Only the creator sees the list and its row on the parent. */
  isPrivate?: boolean;
  /** `type: 'event'` only: when it starts / ends (as on `List`). */
  deadline?: string | null;
  endsAt?: string | null;
  allDay?: boolean;
}

// Calendar types — the calendar is a *view* over dated Lists + dated Tasks in a
// date window (there is no Event collection). See docs/future/calendar-events.md.
export interface CalendarRange {
  from: string; // ISO date (inclusive)
  to: string; // ISO date (inclusive)
}

export interface CalendarResponse {
  from: string;
  to: string;
  /** Dated lists (events by `deadline` start, projects by due date) in window. */
  lists: List[];
  /** Dated tasks (`deadline` / `startTime`) in window. */
  tasks: Task[];
  /** Recurring-event occurrences in window (cancelled ones flagged by `status`). */
  occurrences?: EventOccurrence[];
}

// Weekly-intent progress for a list ("do X ×N per week"): how many completions
// this week vs the target. Drives suggestion ranking (Phase 2 planning).
export interface WeeklyIntentStatus {
  targetCount: number;
  completedThisWeek: number;
  remaining: number;
}

// Lead-time run-up prompt: a dated list whose deadline is near enough to start
// planning its run-up (book flights, buy a gift), before deadline-urgency ranking
// surfaces its tasks.
export interface RunUpPrompt {
  list: Pick<List, '_id' | 'name' | 'type' | 'color' | 'deadline'>;
  daysUntil: number;
  weeksUntil: number;
  taskCount: number;
  incompleteCount: number;
  /** False when no run-up tasks captured yet — the strongest nudge to plan. */
  hasRunUpTasks: boolean;
}

// Task types
export type TaskState = 'todo' | 'in_progress' | 'done';

export interface ProjectSummary {
  total: number;
  done: number;
  inProgress: number;
  /** 0–100, rounded. */
  percent: number;
  overdue: number;
  dueThisWeek: number;
  /** The open task with the soonest deadline. */
  next: Task | null;
}

/** `/tasks` table filters (kept in the URL). `open` = to do + in progress. */
export interface TaskTableFilters {
  q: string;
  state: 'open' | 'all' | TaskState;
  /** List id, or null for every list. */
  list: string | null;
  /** Only tasks assigned to the viewer. */
  mine: boolean;
}

/** A dated thing dragged to another day on a calendar. */
export type CalendarMoveItem = { kind: 'task'; task: Task } | { kind: 'list'; list: List };

export type TaskSortKey = 'title' | 'list' | 'state' | 'deadline';

export interface TaskSort {
  key: TaskSortKey;
  dir: 'asc' | 'desc';
}
export type ScheduleType = 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';
export type RecurrenceType =
  | 'daily'
  | 'every-other-day'
  | 'weekly'
  | 'bi-weekly'
  | 'monthly'
  | 'quarterly'
  | 'bi-annually'
  | 'annually'
  | null;

export interface TaskSchedule {
  type: ScheduleType;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  startDate?: string;
  endDate?: string;
}

export interface TaskMetadata {
  // Shopping
  quantity?: number;
  unit?: string;
  category?: string;
  lastPrice?: number;
  // Workout
  sets?: number;
  reps?: number;
  weight?: number;
  duration?: number;
  /** Workout-specific metadata bag (mirrors backend `metadata.workout` Mixed type). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  workout?: any;
  // Learning
  targetMinutes?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Present when the task is a trainer appointment. */
  appointment?: AppointmentMetadata;
}

export type AssigneeAcceptanceStatus = 'pending' | 'accepted' | 'declined';

/** A sub-list as seen from the task that opens it, with the child's progress. */
export interface SubListSummary {
  _id: string;
  name: string;
  type?: ListType;
  color?: number;
  done: number;
  total: number;
  /** Open items in progress or on the viewer's plan today. */
  active?: number;
}

/** A household room and its open chores (`groupByRoom`). */
export interface RoomGroup {
  key: string;
  name: string;
  icon?: string;
  tasks: Task[];
}

/** A project's page, as `partitionProjectTasks` splits its tasks. */
export interface ProjectSections<T> {
  /** Lists inside the project, unfinished ones first. */
  lists: { task: T; list: SubListSummary }[];
  /** Events inside the project (dated sub-lists), opened rather than expanded. */
  events: { task: T; list: SubListSummary }[];
  /** Recurring events on the project (sessions, check-ins). */
  recurring: T[];
  /** Tasks that stand on their own, not in a list. */
  open: T[];
  done: T[];
}

/** A guest's reply on a `guests` list. `pending` means no reply yet. */
export type RsvpStatus = 'yes' | 'no' | 'pending';

export interface TaskRsvp {
  status: RsvpStatus;
  /** The source system's id for the guest (set by integrations). */
  externalId?: string;
  /** The invitation the guest is on, e.g. "The Murphys". */
  party?: string;
  /** Also coming the day after (the wedding site's second-day question). */
  dayAfter?: boolean;
  dietary?: string;
  /** The party's message to the hosts. */
  note?: string;
  respondedAt?: string | null;
}

/** Counts shown on a guest list's header (see `summariseGuests`). */
export interface GuestSummary {
  total: number;
  yes: number;
  no: number;
  pending: number;
  dayAfter: number;
  /** Attending guests with a dietary requirement. */
  dietary: number;
}

export type GuestFilter = 'all' | RsvpStatus | 'dietary';

export interface CreateGuestListResponse {
  list: List;
  task: Task;
}

export type IntegrationScope = 'guests:write' | 'tickets:triage';

// ── Bug reports (docs/features/bug-reports.md) ──

export type TicketSeverity = 'minor' | 'annoying' | 'blocking';
export type TicketPlatform = 'web' | 'ios' | 'android';
export type TicketStatus = 'new' | 'triaging' | 'valid' | 'invalid' | 'needs_info' | 'fix_proposed' | 'fixed' | 'closed';
export type TicketVerdict = 'valid' | 'invalid' | 'needs_info';

/** Captured by the app when the report is sent, not typed by the reporter. */
export interface TicketContext {
  platform: TicketPlatform;
  appVersion?: string;
  /** The screen or route the reporter came from. */
  screen?: string;
  /** Browser user agent, or OS and version on mobile. */
  device?: string;
}

export interface CreateTicketRequest {
  title: string;
  description?: string;
  expected?: string;
  severity?: TicketSeverity;
  context: TicketContext;
}

/** What a reporter sees about their own report. */
export interface MyTicket {
  _id: string;
  number: number;
  title: string;
  severity: TicketSeverity;
  status: TicketStatus;
  summary: string | null;
  prUrl: string | null;
  createdAt: string;
}

export interface TicketAssessment {
  verdict: TicketVerdict;
  summary: string;
  reasoning?: string;
  suspectedArea?: string;
  confidence?: 'low' | 'medium' | 'high';
  assessedBy: 'claude-api' | 'claude-code' | 'human';
  model?: string;
  assessedAt: string;
}

/** A ticket with its triage state (admin view). */
export interface Ticket {
  number: number;
  title: string;
  description: string;
  expected: string;
  severity: TicketSeverity;
  context: TicketContext;
  status: TicketStatus;
  assessment: TicketAssessment | null;
  fix: { issueUrl?: string; branch?: string; prUrl?: string } | null;
  createdAt: string;
}

/** A token an outside system (e.g. an n8n workflow) uses to write to one list. */
export interface IntegrationToken {
  _id: string;
  name: string;
  /** The token's first characters, to tell tokens apart. */
  prefix: string;
  scopes: IntegrationScope[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

/** Returned once, on creation: `token` is the only time the secret is shown. */
export interface CreatedIntegrationToken {
  token: string;
  integrationToken: IntegrationToken;
}

/** `members` are ids when saving, people when read. */
export interface TaskRotation {
  members: (string | LedgerPerson)[];
  turn: number;
}

/** The task a check task points at, as the group schedule and task detail return it. */
export interface CheckTarget {
  _id: string;
  title: string;
  state: TaskState;
  deadline?: string;
  assignees: LedgerPerson[];
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  type?: TaskType | string;
  owner: User | string;
  assignees: User[] | string[];
  assigneeStatus?: Record<string, AssigneeAcceptanceStatus>;
  list?: List | string; // The list this task belongs to
  /** The list this task opens. List detail and task detail return it as a {@link SubListSummary}. */
  subList?: SubListSummary | string | null;
  /** A row that opens a list was dragged on the board: its `state` is the column, not its items'. */
  boardPinned?: boolean;
  /** Only the owner sees this task, even on a shared list. */
  isPrivate?: boolean;
  /** Left out of everything shared with the owner's circle, counts included. */
  hiddenFromCircle?: boolean;
  /** Set on rows of a `guests` list. */
  rsvp?: TaskRsvp;
  /** Set on the task that mirrors a bug report ticket (Support Tickets list). */
  ticket?: string | null;
  group?: Group | string; // Deprecated, kept for compatibility
  state: TaskState;
  deadline?: string | null;
  startTime?: string;
  isTemplate?: boolean;
  templateId?: string;
  templateRef?: string; // Reference to ItemTemplate
  schedule?: TaskSchedule;
  priority?: number;
  metadata?: TaskMetadata; // Instance-specific overrides
  recurring?: 'daily' | 'weekly' | 'monthly' | null; // Deprecated
  effort?: number; // Effort in minutes
  recurrence?: RecurrenceType;
  listTemplateType?: string; // e.g., 'household-chores'
  listTemplateTaskKey?: string; // e.g., 'clean_kitchen'
  parent?: Task | string;
  sortOrder?: number;
  sharedCompletion?: boolean; // If true, task is marked done for all group members when one completes it
  rolloverSnoozedUntil?: string | null;
  /** Set when the task is soft-deleted (archived), e.g. a workout session. */
  archivedAt?: string | null;
  /** Present ⇒ the task is a recurring, time-slotted event (lesson, appointment, focus block). */
  eventSchedule?: EventSchedule | null;
  /** The event task this task preps for / belongs to (e.g. practice → lesson). */
  linkedEvent?: string | null;
  /** A chore rota: whoever's turn it is is the sole assignee; completing it passes the turn on. */
  rotation?: TaskRotation | null;
  /** A check on someone else's task (a parent checking a child's homework); populated on reads. */
  checkOf?: string | CheckTarget | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Recurring events ────────────────────────────────────────────────────────
// A recurring event is a Task with `eventSchedule`, usually filed on a hobby /
// project List alongside the tasks linked to it. Occurrences are expanded by
// the backend on read. See docs/features/recurring-events.md.

export type EventOccurrenceStatus = 'scheduled' | 'cancelled' | 'moved';

/** Per-occurrence override keyed by the occurrence's original local date. */
export interface OccurrenceException {
  date: string; // 'YYYY-MM-DD'
  status: Exclude<EventOccurrenceStatus, 'scheduled'>;
  newDate?: string; // 'YYYY-MM-DD'
  newStartTime?: string; // 'HH:mm'
}

export interface EventSchedule {
  /** 0 = Sunday … 6 = Saturday (JS convention). */
  daysOfWeek: number[];
  /** 1 = weekly, 2 = every other week, … up to 4. */
  intervalWeeks: number;
  /** Local wall-clock start, 'HH:mm', in `timezone`. */
  startTime: string;
  durationMinutes: number;
  /** IANA timezone the wall-clock time is interpreted in. */
  timezone: string;
  /** First date of the series, 'YYYY-MM-DD'. Anchors the week interval. */
  startDate: string;
  endDate?: string | null;
  location?: string;
  exceptions: OccurrenceException[];
}

/** Client payload for an event schedule — exceptions are server-owned. */
export type EventScheduleInput = Omit<EventSchedule, 'exceptions' | 'intervalWeeks' | 'durationMinutes'> & {
  intervalWeeks?: number;
  durationMinutes?: number;
};

export interface EventSummary {
  _id: string;
  title: string;
  description?: string;
  list?: Pick<List, '_id' | 'name' | 'type' | 'color'> | string | null;
  eventSchedule: EventSchedule;
  /** Who goes (ids): the child and the parent driving, say. */
  assignees?: string[];
}

/** One concrete occurrence of a recurring event. */
export interface EventOccurrence {
  /** Original scheduled local date — the key for cancel / move. */
  occurrenceDate: string;
  /** Actual local date (differs from `occurrenceDate` when moved). */
  date: string;
  startTime: string;
  durationMinutes: number;
  /** UTC ISO start / end. */
  start: string;
  end: string;
  status: EventOccurrenceStatus;
  event: EventSummary;
  linkedTasks: Array<Pick<Task, '_id' | 'title' | 'state'>>;
  /** Completions of linked tasks since the previous occurrence (prep progress). */
  prepCompletions: number;
}

/** The occurrence an edit was opened from (Today / a day's schedule). */
export type OccurrenceRef = Pick<EventOccurrence, 'occurrenceDate' | 'date' | 'startTime'>;

export interface EventOccurrencesResponse {
  from: string;
  to: string;
  occurrences: EventOccurrence[];
}

export interface EventDetailResponse {
  event: Task & { eventSchedule: EventSchedule };
  linkedTasks: Task[];
  /** Occurrences over the next ~8 weeks. */
  upcoming: EventOccurrence[];
}

export interface CreateEventRequest {
  title: string;
  description?: string;
  list?: string | null;
  eventSchedule: EventScheduleInput;
}

export type UpdateEventRequest = Partial<CreateEventRequest> & { id: string };

export interface SetOccurrenceRequest {
  id: string;
  /** The occurrence's original date ('YYYY-MM-DD'). */
  date: string;
  status: EventOccurrenceStatus;
  newDate?: string;
  newStartTime?: string;
}

/** Suggestion boost: the task preps for an event happening soon. */
export interface EventPrep {
  event: { _id: string; title: string };
  start: string;
  daysUntil: number;
}

export interface ChoreSuggestion {
  task: Task;
  effortBucket: 5 | 10 | 15;
  daysSinceCompletion: number | null;
  /** Weekly-intent progress for the task's list, when it has an active "do X ×N" intent. */
  intent?: WeeklyIntentStatus | null;
  /** Turn-taking hint for a shared chore: the member suggested to take it. */
  suggestedOwner?: { _id: string; name: string } | null;
}

export interface ChoreSuggestionsResponse {
  suggestions: ChoreSuggestion[];
  longChore: {
    task: Task;
    daysSinceCompletion: number | null;
    intent?: WeeklyIntentStatus | null;
    suggestedOwner?: { _id: string; name: string } | null;
  } | null;
}

// Group types — named collection of people (household, friends, organisation)
export type GroupType = 'household' | 'family' | 'friends' | 'organisation';

export interface Group {
  _id: string;
  name: string;
  type?: GroupType;
  users: User[] | string[];
  admins: User[] | string[];
  owner: User | string;
  autoAcceptAssignments?: boolean;
  /** ISO 4217 code for the group's expenses (default EUR). */
  defaultCurrency?: string;
  createdAt: string;
  updatedAt: string;
}

// Group cost-splitting (docs/features/invitations.md, Track B). Money is integer minor units (cents).
export type SplitType = 'equal' | 'exact';

export interface LedgerPerson {
  _id: string;
  name: string;
  email?: string;
}

export interface ExpenseShare {
  user: LedgerPerson;
  owed: number;
}

export interface Expense {
  _id: string;
  group: string;
  description: string;
  amount: number;
  currency: string;
  paidBy: LedgerPerson;
  splitType: SplitType;
  participants: ExpenseShare[];
  category?: string;
  date: string;
  createdBy: string;
  createdAt: string;
}

export interface CreateExpenseInput {
  groupId: string;
  description: string;
  amount: number;
  paidBy?: string;
  splitType?: SplitType;
  /** User ids for an equal split; `{ user, owed }` for an exact one. */
  participants: string[] | { user: string; owed: number }[];
  category?: string;
  date?: string;
}

export interface Settlement {
  _id: string;
  group: string;
  from: LedgerPerson;
  to: LedgerPerson;
  amount: number;
  currency: string;
  method?: string;
  date: string;
  createdAt: string;
}

export interface CreateSettlementInput {
  groupId: string;
  to: string;
  amount: number;
  from?: string;
  method?: string;
}

export interface GroupBalances {
  currency: string;
  totalSpent: number;
  /** Positive = is owed money, negative = owes. Sorted most-owed first. */
  balances: { user: LedgerPerson; net: number }[];
  /** Simplified payments that would square everyone up. */
  transfers: { from: LedgerPerson; to: LedgerPerson; amount: number }[];
}

/** One row of a group's ledger feed: an expense or a payment back, newest first. */
export type LedgerFeedItem =
  | { kind: 'expense'; at: string; expense: Expense }
  | { kind: 'settlement'; at: string; settlement: Settlement };

/** The add-expense form as the person is filling it in (web modal, mobile sheet). */
export interface ExpenseDraft {
  description: string;
  amountText: string;
  paidBy: string;
  splitType: SplitType;
  participants: string[];
  /** Exact split: what each person typed. */
  shares: Record<string, string>;
}

/** How a ledger amount reads for the viewer: green when owed, red when owing. */
export type LedgerTone = 'owed' | 'owes' | 'square';

export type ExpenseDraftAction =
  | { type: 'set'; field: 'description' | 'amountText' | 'paidBy'; value: string }
  | { type: 'splitType'; value: SplitType }
  | { type: 'toggle'; userId: string }
  | { type: 'share'; userId: string; value: string };

// Daily Plan types
export type DailyPlanItemStatus = 'planned' | 'in_progress' | 'completed' | 'skipped';

/** A pinned list with its tasks, as returned by `GET /home`. */
export interface PinnedListSummary {
  _id: string;
  name: string;
  type?: string;
  color?: number;
  tasks: Task[];
}

export interface DailyPlanItem {
  _id: string;
  task: Task | string;
  order: number;
  status: DailyPlanItemStatus;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
}

export interface DailyPlan {
  _id: string;
  user: User | string;
  date: string;
  items: DailyPlanItem[];
  userConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RolloverAction = 'complete' | 'today' | 'tomorrow' | 'next_week';

export type RolloverSource = 'yesterday_plan' | 'missed_recurring' | 'past_deadline';

export interface RolloverItem {
  task: Task;
  source: RolloverSource;
  /** Days past the relevant deadline / day. Only set for past_deadline. */
  daysOverdue?: number;
}

// Weekly Plan types
export interface WeeklyPlanItem {
  _id: string;
  task: Task | string;
  // 0 = Sunday, 1 = Monday, ..., 6 = Saturday. `null` = committed this week
  // with no specific day ("any day").
  estimatedDay: number | null;
  order: number;
  status: DailyPlanItemStatus;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
}

/**
 * A "how many times this week" intent. Either derived from a list's weekly
 * quota (`fromQuota`, with `list` set) or a free-text one-off (`label`).
 */
// Mobile create/edit-list form draft (mobile/src/components/list-form).
export type ListFormStep = 'details' | 'items' | 'share';

export interface ListDraftItem {
  /** Task id for items already on the list, else a temporary id. */
  id: string;
  title: string;
  description?: string;
  templateId?: string;
  assignedTo: string[];
  /** Every group member must do it (sharedCompletion). */
  mandatory: boolean;
  /** Already saved on the list (edit mode); not re-created on save. */
  isExisting: boolean;
}

/** A new event is one-off (a dated event list), recurring (a scheduled task) or a
 *  deadline (a project list due on a date, optionally at a time). */
export type EventKind = 'once' | 'recurring' | 'deadline';

/** A due date as a form edits it. */
export interface DeadlineDraft {
  /** Local date 'YYYY-MM-DD' or null. */
  deadline: string | null;
  /** 'HH:mm', or '' when it's due on the day rather than at a time. */
  time: string;
}

/** An event's start and end as a form edits them (local date keys + times). */
export interface EventTimesDraft {
  /** Local date 'YYYY-MM-DD' or null. */
  deadline: string | null;
  /** Local date 'YYYY-MM-DD' the event ends on, or null (only with a deadline). */
  endsAt: string | null;
  /** Events only: 'HH:mm' the event starts / ends ('' = no end time). Ignored when allDay. */
  startTime: string;
  endTime: string;
  allDay: boolean;
}

export interface ListFormDraft extends EventTimesDraft {
  step: ListFormStep;
  name: string;
  /** Optional note shown on the list's page. */
  description: string;
  type: ListType;
  /** Non-event lists: the deadline's time ('' = due on the day). */
  deadlineTime: string;
  /** New event: the list it's made inside ('' = none). */
  parentId: string;
  /** Event type: an existing event this list is added to ('' = a new event). */
  eventId: string;
  /** Adding to an existing event: what kind of list, and whether only you see it. */
  subListType: SubListType;
  isPrivate: boolean;
  /** Digits only; '' means no weekly target. */
  weeklyQuota: string;
  items: ListDraftItem[];
  newItemTitle: string;
  groupId: string | null;
}

export interface WeeklyIntent {
  _id?: string;
  list?: List | string;
  label?: string;
  targetCount: number;
  fromQuota?: boolean;
  /** For free-text priorities: the task created to make the priority trackable/schedulable. */
  task?: Task | string;
}

export type CapacityEnergy = 'low' | 'medium' | 'high';
export type CapacitySundayMode = 'prep' | 'rest' | 'social';
/** Focus chips captured for the week. */
export type CapacityFocus = 'rest' | 'social' | 'save_money' | 'cook_more' | 'hobby' | 'project';

/** Lightweight, reflective capture of the week's shape (does not yet drive ranking). */
export interface WeeklyCapacity {
  energy?: CapacityEnergy;
  away?: boolean;
  focus?: CapacityFocus[];
  sundayMode?: CapacitySundayMode;
  notes?: string;
}

/**
 * A loose weekly commitment to a whole list ("get some of this done this week")
 * without picking specific tasks. The daily planner prompts the user to choose a
 * task from each focus list day by day.
 */
export interface WeeklyFocusList {
  _id: string;
  list: List | string;
}

export interface WeeklyPlan {
  _id: string;
  user: User | string;
  weekStartDate: string;
  intentions: WeeklyIntent[];
  focusLists: WeeklyFocusList[];
  capacity: WeeklyCapacity;
  items: WeeklyPlanItem[];
  userConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

// Task Completion types
export interface CompletionMetadata {
  price?: number;
  quantity?: number;
  store?: string;
  sets?: number;
  reps?: number[];
  weight?: number;
  duration?: number;
  minutesPracticed?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  rating?: number;
}

export interface WorkoutSet {
  setNumber: number;
  weight?: number;
  reps?: number;
  duration?: number;  // for timed exercises
  restTime?: number;  // actual rest taken
  rpe?: number;       // Rate of Perceived Exertion (1-10)
  notes?: string;
  completedAt?: string;
}

export interface ExecutionData {
  // For workout tracking: set-by-set logging
  sets?: WorkoutSet[];

  // For time-based tasks
  totalDuration?: number;  // seconds
  startTime?: string;
  endTime?: string;

  // For chores/tasks with subtasks
  subtasksCompleted?: string[];

  // General metrics
  difficultyRating?: number;  // 1-5
  qualityRating?: number;     // 1-5

  // Allow any additional custom fields
  [key: string]: unknown;
}

export interface TaskCompletion {
  _id: string;
  task: Task | string;
  user: User | string;
  list?: List | string;
  completedAt: string;
  skipped: boolean;
  notes?: string;
  executionData?: ExecutionData;  // Rich execution tracking
  metadata?: CompletionMetadata;  // Kept for backward compatibility
  createdAt: string;
}

// Type types
export type TypeFormat = 'checkbox' | 'timed-event' | 'counter' | 'text' | 'workout-list' | 'shopping-list';

export interface TaskType {
  _id: string;
  name: string;
  format: TypeFormat;
  itemType?: string;
  createdAt: string;
  updatedAt: string;
}

// Note types: a title + body on a list, an item, or a workout session (docs/features/notes.md)
export type NoteVisibility = 'private' | 'shared';

export interface Note {
  _id: string;
  title: string;
  body: string;
  author: Pick<User, '_id' | 'name'>;
  list: string;
  task: string | null;
  workoutSession: string | null;
  visibility: NoteVisibility;
  createdAt: string;
  updatedAt: string;
}

/** Pass at least one of list, task or workoutSession. */
export interface NoteQuery {
  list?: string;
  task?: string;
  workoutSession?: string;
}

/** With no list, task or session the note goes on the author's default list. */
export interface CreateNoteRequest extends NoteQuery {
  title: string;
  body?: string;
  visibility?: NoteVisibility;
  /** Makes a repeated create (offline replay) return the first note. */
  clientRef?: string;
}

export interface UpdateNoteRequest {
  id: string;
  title?: string;
  body?: string;
  visibility?: NoteVisibility;
}

/** Notes the caller can read on each item of a list, keyed by task id. */
export type NoteCounts = Record<string, number>;

// Auth types
export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  showUnauthorizedModal: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  clientType?: 'mobile' | 'web';
}

export interface RegisterCredentials {
  /** Optional only for a coach upgrade of an existing account. */
  name?: string;
  email: string;
  password: string;
  phone?: string;
  clientType?: 'mobile' | 'web';
  // When signing up via an invite link, redeem it immediately after account creation
  inviteToken?: string;
  /** 'coach' from the web coach signup form. An existing email + its password upgrades that account. */
  role?: UserRole;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  /** Coach signup only: true when an existing account was upgraded rather than created. */
  upgraded?: boolean;
}

/** Coach plan payment status; set by admins by hand until payments are integrated. */
export type SubscriptionStatus = 'none' | 'trialing' | 'active' | 'past_due' | 'cancelled';

export interface UserSubscription {
  status: SubscriptionStatus;
  provider: 'stripe' | null;
  externalCustomerId: string | null;
  currentPeriodEnd: string | null;
}

/** A seeded persona an admin can view the app as (docs/development/personas.md#impersonation). */
export interface PersonaSummary {
  _id: string;
  name: string;
  email: string;
  role?: UserRole;
}

// Back-office admin panel (docs/features/admin-panel.md)
export interface AdminUserSummary {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isAdmin: boolean;
  disabledAt: string | null;
  subscription?: UserSubscription;
  createdAt: string;
  lastActive?: string;
}

export interface AdminUserDetail extends AdminUserSummary {
  phone?: string;
  verified_email: boolean;
}

export interface AdminUserListResponse {
  users: AdminUserSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuditLogEntry {
  _id: string;
  actor: Pick<User, '_id' | 'name' | 'email'> | null;
  action: 'user.update';
  changes: Record<string, { from: unknown; to: unknown }>;
  createdAt: string;
}

export interface AdminUserDetailResponse {
  user: AdminUserDetail;
  stats: { listsOwned: number; clients: number };
  audit: AuditLogEntry[];
}

/** Fields an admin may change; admin rights and passwords are deliberately absent. */
export interface AdminUserUpdate {
  name?: string;
  email?: string;
  role?: UserRole;
  disabled?: boolean;
  subscriptionStatus?: SubscriptionStatus;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

// API response types
export interface ApiError {
  error: string;
  details?: Array<{ field: string; message: string }>;
}

// List Template types
export interface ListTemplateSummary {
  type: string;
  name: string;
  description: string;
  icon?: string;
  supportsSharing: boolean;
}

export interface ListTemplateRoom {
  key: string;
  name: string;
  defaultCount: number;
  icon?: string;
}

export interface ListTemplateTask {
  key: string;
  title: string;
  room: string | null;
  effort: number;
  recurrence: RecurrenceType;
  description: string;
}

export interface ListTemplate {
  type: string;
  name: string;
  description: string;
  icon?: string;
  listType: ListType;
  supportsSharing: boolean;
  rooms: ListTemplateRoom[];
  suggestedTasks: ListTemplateTask[];
}

export interface CreateFromTemplateRequest {
  templateType: string;
  name?: string;
  sharedWith?: string[];
  rooms?: Record<string, number>;
  selectedTasks: string[];
  taskCustomizations?: Record<string, { effort?: number; recurrence?: RecurrenceType }>;
  customRooms?: Array<{ name: string; count: number }>;
}

export interface CreateFromTemplateResponse {
  list: List;
  tasks: Task[];
  taskCount: number;
}

// Item Template types (Task Bank)
export type ItemCategory = 'exercise' | 'chore' | 'shopping-item' | 'project-task' | 'general';

export interface ItemTemplateMetadata {
  // For exercises
  sets?: number;
  reps?: number;
  duration?: number;  // seconds
  restTime?: number;  // seconds between sets
  weight?: number;
  equipment?: string;

  // For chores
  estimatedDuration?: number;  // minutes
  frequency?: string;

  // For shopping items
  unit?: string;
  defaultQuantity?: number;

  // General
  difficulty?: 'easy' | 'medium' | 'hard';

  // Allow any other custom fields
  [key: string]: unknown;
}

export interface ItemTemplate {
  _id: string;
  title: string;
  description?: string;
  category: ItemCategory;
  isPublic: boolean;
  creator: User | string;
  tags: string[];
  defaultMetadata?: ItemTemplateMetadata;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemTemplateRequest {
  title: string;
  description?: string;
  category?: ItemCategory;
  isPublic?: boolean;
  tags?: string[];
  defaultMetadata?: ItemTemplateMetadata;
}

export interface UpdateItemTemplateRequest {
  title?: string;
  description?: string;
  category?: ItemCategory;
  isPublic?: boolean;
  tags?: string[];
  defaultMetadata?: ItemTemplateMetadata;
}

export interface SearchItemTemplatesRequest {
  query?: string;
  category?: ItemCategory | 'all';
  limit?: number;
}

// Trainer portal types (docs/features/trainer-portal.md)

export interface ProgrammeAssignment {
  sourceList: string | null;
  trainerClient: string | null;
  client: string | null;
  assignedAt: string | null;
  /** One current programme per client; missing on older copies = current. */
  status?: ProgrammeAssignmentStatus;
  endedAt?: string | null;
  /** The client may edit their copy; missing = true. False is the coach's future "lock". */
  clientCanEdit?: boolean;
}

export type ProgrammeAssignmentStatus = 'current' | 'past';

export type TrainerClientStatus = 'invited' | 'active' | 'archived';
export type BillingPlan = 'session_pack' | 'monthly' | 'per_session';
export type BillingStatus = 'none' | 'active' | 'past_due' | 'cancelled';

/** Reserved for the planned payments integration; not wired to a provider yet. */
export interface TrainerClientBilling {
  provider: 'stripe' | null;
  externalCustomerId: string | null;
  plan: BillingPlan | null;
  /** Minor units (cents). */
  rate: number | null;
  currency: string;
  sessionsRemaining: number | null;
  status: BillingStatus;
}

/** Trainer-facing status of a client's latest invite (pending · expired · declined · revoked · accepted). */
export type TrainerInviteStatus = 'pending' | 'expired' | 'declined' | 'revoked' | 'accepted';

export interface TrainerClientInvite {
  status: TrainerInviteStatus;
  sentAt: string;
  expiresAt: string;
}

/** Returned when an invite is (re)issued: the link can be shared by hand if email is off. */
export interface TrainerInviteResult {
  invite: TrainerClientInvite | null;
  inviteUrl: string | null;
  emailSent: boolean;
}

export interface TrainerClientStats {
  programmes: number;
  currentProgramme: string | null;
  lastSessionAt: string | null;
  sessionsLast30Days: number;
  nextAppointmentAt: string | null;
}

export interface TrainerClient {
  _id: string;
  trainer: string;
  clientUser: Pick<User, '_id' | 'name' | 'email' | 'image_url'> | null;
  name: string;
  email: string | null;
  phone: string | null;
  goals: string;
  notes: string;
  status: TrainerClientStatus;
  billing: TrainerClientBilling;
  stats?: TrainerClientStats;
  /** Latest invite while the client hasn't accepted; null once linked or never invited. */
  invite?: TrainerClientInvite | null;
  createdAt: string;
  updatedAt: string;
}

export interface TrainerClientInput {
  name?: string;
  email?: string | null;
  phone?: string | null;
  goals?: string;
  notes?: string;
  status?: TrainerClientStatus;
  billing?: Partial<Pick<TrainerClientBilling, 'plan' | 'rate' | 'currency' | 'sessionsRemaining'>>;
}

export interface TrainerClientDetailResponse {
  client: TrainerClient;
  programmes: Pick<List, '_id' | 'name' | 'color' | 'assignment' | 'createdAt'>[];
}

export interface ProgrammeSummary extends List {
  sessionCount: number;
  assignedCount: number;
}

export interface ClientProgressWeek {
  weekStart: string;
  sessions: number;
  volume: number;
}

export interface ClientExercisePoint {
  date: string;
  topWeight: number;
  /** Reps on the heaviest set. */
  topReps: number;
  volume: number;
  e1rm: number;
  reps: number;
}

export interface ClientExerciseSeries {
  name: string;
  points: ClientExercisePoint[];
}

export interface ClientRecentSession {
  _id: string;
  startTime: string;
  duration?: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  overallRPE?: number;
  sessionName: string | null;
  programmeName: string | null;
}

export interface ClientProgress {
  summary: {
    completedSessions: number;
    sessionsLast30Days: number;
    lastSessionAt: string | null;
    averageRpe: number | null;
    totalVolume: number;
  };
  weekly: ClientProgressWeek[];
  exercises: ClientExerciseSeries[];
  recentSessions: ClientRecentSession[];
}

export interface SessionSetLog {
  setNumber: number;
  weight: number | null;
  reps: number | null;
  rpe: number | null;
  completed: boolean;
}

export interface SessionExerciseBreakdown {
  id: string | null;
  label: string;
  /** Performed movement (the substitute when swapped). */
  name: string;
  /** Prescribed movement when it was swapped, else null. */
  prescribedName: string | null;
  section: 'warmup' | 'exercise' | 'cooldown';
  setGroup: string | null;
  prescription: { sets: string | null; reps: string | null; rpe: string | null; tempo: string | null; restSeconds: number | null };
  sets: SessionSetLog[];
  status: 'done' | 'skipped' | 'not_logged';
  skipReason: string | null;
  notes: string | null;
  volume: number;
  topWeight: number | null;
}

export interface ClientSessionBreakdown {
  session: {
    _id: string;
    startTime: string;
    endTime: string | null;
    duration: number | null;
    status: ClientRecentSession['status'];
    overallRPE: number | null;
    notes: string | null;
    mood: string | null;
    sessionName: string;
    programmeName: string;
    programmeId: string;
  };
  totals: { volume: number; sets: number; reps: number; exercisesDone: number; exercisesTotal: number };
  exercises: SessionExerciseBreakdown[];
}

export type AppointmentKind = 'session' | 'assessment' | 'check_in' | 'consultation';

export interface AppointmentMetadata {
  trainerClient: string;
  durationMinutes: number;
  location: string;
  kind: AppointmentKind;
  notes: string;
}

export interface CreateAppointmentRequest {
  clientId: string;
  /** ISO 8601 start. */
  startTime: string;
  durationMinutes?: number;
  kind?: AppointmentKind;
  title?: string;
  location?: string;
  notes?: string;
}

export interface ParsedProgrammeExercise {
  name: string;
  section: 'warmup' | 'main' | 'cooldown';
  exerciseId: string;
  setGroup: string | null;
  sets: number;
  reps: string;
  tempo: string | null;
  restSeconds: number | null;
  rpe: string | null;
  notes: string[];
  videoUrl: string | null;
  equipment: string | null;
}

export interface ProgrammeImportPreview {
  name: string;
  preview: {
    sessions: { title: string; sheetName: string; exercises: ParsedProgrammeExercise[] }[];
    skippedSheets: string[];
  };
}

export interface ProgrammeImportResult {
  name: string;
  list: List;
  sessions: number;
  exercises: number;
  createdExercises: string[];
  skippedSheets: string[];
}

// Workout types
export * from './types-workout';

/** Who's doing what across a group's lists (GET /groups/:id/schedule). Only lists the caller is on. */
export interface GroupScheduleResponse {
  from: string;
  to: string;
  members: LedgerPerson[];
  lists: Pick<List, '_id' | 'name' | 'type' | 'color'>[];
  /** Dated tasks in the window. */
  tasks: Task[];
  /** Undated recurring jobs and rotas. */
  routines: Task[];
  occurrences: EventOccurrence[];
}

/** One row of the family lens: a member's dated work by day, plus their routines and rota turns. */
export interface PersonSchedule {
  person: LedgerPerson;
  /** dayKey (YYYY-MM-DD, local) → that day's tasks and event occurrences. */
  days: Record<string, { tasks: Task[]; occurrences: EventOccurrence[] }>;
  routines: Task[];
}

/** A check task's state: `ready` once the checked task is done, `waiting` before, `checked` when the check itself is done. */
export type CheckStatus = 'waiting' | 'ready' | 'checked';

// Circle: opt-in sharing of how your day, week or a list is going, with cheers, notes and nudges (docs/features/circle.md)

/** How much a share shows: counts only, or titles too. */
export type CircleDetail = 'progress' | 'titles';
/** What a share is of: today's plan, the week's intentions, or one list. */
export type CircleSubject = 'daily_plan' | 'weekly_intentions' | 'list';
export type CircleMomentKind = 'day_done' | 'intention_met' | 'list_done';
export type CircleFollowStatus = 'pending' | 'following' | 'muted' | 'declined';
export type EncouragementKind = 'cheer' | 'plan_note' | 'nudge';
export type CheerEmoji = '👏' | '🔥' | '💪' | '❤️' | '🎉';
export type NudgeTemplate = 'thinking_of_you' | 'you_got_this' | 'walk_later' | 'how_is_it_going';

export type CirclePerson = Pick<User, '_id' | 'name' | 'image_url'>;

export interface CircleProgress {
  done: number;
  inProgress: number;
  total: number;
}

/** One item of someone's day, as a follower sees it at `titles` detail. */
export interface CircleDayItem {
  task: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
}

/** A weekly intention as a follower sees it ("Gym 2 of 3"). `label` is null at `progress` detail. */
export interface CircleIntention {
  _id: string;
  label: string | null;
  done: number;
  target: number;
  met: boolean;
}

export interface CircleWeekView {
  detail: CircleDetail;
  /** Monday, YYYY-MM-DD. */
  weekStart: string;
  intentions: CircleIntention[];
}

/** A shared list: its name and progress; open-then-done titles at `titles` detail. */
export interface CircleListView {
  _id: string;
  name: string;
  detail: CircleDetail;
  progress: CircleProgress;
  items: CircleDayItem[];
}

/**
 * What a follower may see of someone. The day fields are empty unless
 * `sharesDay`; `items` is empty at `progress` detail.
 */
export interface CircleDayView {
  sharesDay: boolean;
  detail: CircleDetail;
  progress: CircleProgress;
  items: CircleDayItem[];
  week: CircleWeekView | null;
  lists: CircleListView[];
}

/** A celebration from someone you follow: finished their day, met a weekly goal or finished a list. */
export interface CircleMoment {
  _id: string;
  kind: CircleMomentKind;
  label: string;
  day: string;
  createdAt: string;
  person: CirclePerson;
  myCheer: CheerEmoji | null;
}

export interface CircleShareSummary {
  _id: string;
  subject: CircleSubject;
  list: { _id: string; name: string } | null;
  detail: CircleDetail;
  /** Tell followers when the day is done, an intention is met or the list is finished. */
  celebrate: boolean;
  pausedUntil: string | null;
  audience: {
    group: Pick<Group, '_id' | 'name' | 'type'> | null;
    user: CirclePerson | null;
  };
  /** Pending followers have `accepted: false`; declined ones are left out. */
  followers: (CirclePerson & { accepted: boolean })[];
}

export interface CircleFollowing {
  person: CirclePerson;
  follows: { _id: string; status: CircleFollowStatus }[];
  muted: boolean;
  day: CircleDayView;
}

export interface CircleInvitation {
  _id: string;
  owner: CirclePerson;
  detail: CircleDetail;
  subject: CircleSubject;
  list: { _id: string; name: string } | null;
}

export interface CirclePreferences {
  receive?: { cheers?: boolean; planNotes?: boolean; nudges?: boolean; celebrations?: boolean };
  /** The private Sunday recap. */
  weeklyRecap?: boolean;
  quietHours?: { start?: string; end?: string };
  timezone?: string;
  pausedUntil?: string | null;
}

export interface CircleResponse {
  date: string;
  shares: CircleShareSummary[];
  following: CircleFollowing[];
  invitations: CircleInvitation[];
  /** The last two days' celebrations from people you follow. */
  moments: CircleMoment[];
  preferences: CirclePreferences;
}

export interface CreateCircleShareRequest {
  audience: { group?: string; user?: string };
  subject?: CircleSubject;
  /** Required when `subject` is `list`. */
  list?: string;
  detail?: CircleDetail;
  celebrate?: boolean;
}

export interface UpdateCircleShareRequest {
  id: string;
  detail?: CircleDetail;
  celebrate?: boolean;
  pausedUntil?: string | null;
}

export interface PersonDayResponse extends CircleDayView {
  person: CirclePerson;
  date: string;
  /** `targetKey` is `date:YYYY-MM-DD` for the whole day, `task:<id>` for an item or `moment:<id>`. */
  myCheers: { targetKey: string; emoji: CheerEmoji }[];
  nudgedToday: boolean;
}

export interface Encouragement {
  _id: string;
  from: CirclePerson;
  to: string;
  kind: EncouragementKind;
  day: string;
  task: string | null;
  targetKey: string;
  emoji: CheerEmoji | null;
  template: NudgeTemplate | null;
  text: string;
  seenAt: string | null;
  createdAt: string;
}

export interface SendEncouragementRequest {
  to: string;
  kind: EncouragementKind;
  /** The owner's plan date; the server sets it for nudges. */
  day?: string;
  task?: string;
  /** Cheer a celebration (CircleMoment); `day` is the moment's day. */
  moment?: string;
  emoji?: CheerEmoji;
  template?: NudgeTemplate;
  text?: string;
}

export interface SendEncouragementResponse {
  /** False when the recipient isn't taking this kind right now; the sender isn't told why. */
  delivered: boolean;
  encouragement?: Encouragement;
}
