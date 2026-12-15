import type { CheerEmoji, CircleIntention, CircleMoment, CircleProgress, CircleSubject, Encouragement, NudgeTemplate } from '../types';

// Circle display helpers shared by web and mobile (docs/features/circle.md).

export const CHEER_EMOJIS: CheerEmoji[] = ['👏', '🔥', '💪', '❤️', '🎉'];

export const NUDGE_TEMPLATES: { key: NudgeTemplate; label: string }[] = [
  { key: 'thinking_of_you', label: 'Thinking of you today' },
  { key: 'you_got_this', label: 'You’ve got this 💪' },
  { key: 'walk_later', label: 'Fancy a walk later?' },
  { key: 'how_is_it_going', label: 'How’s today going?' },
];

export const PLAN_NOTE_MAX = 280;

export const nudgeLabel = (template: NudgeTemplate | null): string =>
  NUDGE_TEMPLATES.find((t) => t.key === template)?.label ?? '';

export const dayTargetKey = (day: string) => `date:${day}`;
export const taskTargetKey = (taskId: string) => `task:${taskId}`;
export const momentTargetKey = (momentId: string) => `moment:${momentId}`;

/** What a share is of, from the owner's side: "My day", "My week" or the list's name. */
export function shareSubjectLabel(subject: CircleSubject, list?: { name: string } | null): string {
  if (subject === 'weekly_intentions') return 'My week';
  if (subject === 'list') return list?.name ?? 'A list';
  return 'My day';
}

/** What someone wants to share with you: "their day", "their week" or "Wedding". */
export function invitationSubjectLabel(subject: CircleSubject, list?: { name: string } | null): string {
  if (subject === 'weekly_intentions') return 'how their week is going';
  if (subject === 'list') return `progress on ${list?.name ?? 'a list'}`;
  return 'how their day is going';
}

/** "Gym · 2 of 3", or "Goal 2 · 2 of 3" when the label is private. */
export const intentionLabel = (intention: CircleIntention, index: number): string =>
  `${intention.label || `Goal ${index + 1}`} · ${Math.min(intention.done, intention.target)} of ${intention.target}`;

/** "finished their day", "met their weekly goal: Gym", "finished Wedding". */
export function momentLabel({ kind, label }: Pick<CircleMoment, 'kind' | 'label'>): string {
  if (kind === 'day_done') return 'finished their day';
  if (kind === 'list_done') return `finished ${label}`;
  return label ? `met their weekly goal: ${label}` : 'met a weekly goal';
}

/** "3 of 5 done", or "Nothing planned yet". */
export function circleProgressLabel({ done, total }: CircleProgress): string {
  if (total === 0) return 'Nothing planned yet';
  if (done === total) return `All ${total} done`;
  return `${done} of ${total} done`;
}

/** 0–1 for a progress ring. */
export const circleProgressRatio = ({ done, total }: CircleProgress): number => (total ? done / total : 0);

export interface CheerChip {
  emoji: CheerEmoji;
  names: string[];
}

/** Cheers grouped by what they cheered, then by emoji: `targetKey` → chips. */
export function cheersByTarget(encouragements: Encouragement[]): Map<string, CheerChip[]> {
  const byTarget = new Map<string, CheerChip[]>();
  encouragements.forEach((e) => {
    if (e.kind !== 'cheer' || !e.emoji) return;
    const chips = byTarget.get(e.targetKey) ?? [];
    const chip = chips.find((c) => c.emoji === e.emoji);
    if (chip) chip.names.push(e.from.name);
    else chips.push({ emoji: e.emoji, names: [e.from.name] });
    byTarget.set(e.targetKey, chips);
  });
  return byTarget;
}

/** Notes and nudges still waiting on Today, newest first. */
export const pendingCircleMessages = (encouragements: Encouragement[]): Encouragement[] =>
  encouragements.filter((e) => e.kind !== 'cheer' && !e.seenAt);
