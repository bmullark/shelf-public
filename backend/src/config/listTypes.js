// The List.type enum, shared by the model and the route validators so they can't drift.
// `guests` holds an event's guest list: one row per guest with an RSVP (Task.rsvp).
// `learning` is legacy: folded into `hobby` (scripts/foldLearningIntoHobby.js).
const LIST_TYPES = ['standard', 'shopping', 'workout', 'learning', 'project', 'event', 'household', 'hobby', 'guests'];

// An event person's reply (List.attendance[].status).
const ATTENDANCE_STATUSES = ['invited', 'going', 'maybe', 'declined'];

module.exports = { LIST_TYPES, ATTENDANCE_STATUSES };
