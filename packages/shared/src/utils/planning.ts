import type { ChoreSuggestionsResponse } from '../types';

type ChoreSuggestionLike = NonNullable<ChoreSuggestionsResponse['longChore']>;

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Day a weekly-plan item is pencilled in for (`estimatedDay` is 0 = Sunday). */
export const commitmentDayLabel = (estimatedDay: number | null): string =>
  estimatedDay === null ? 'Any day' : DAY_SHORT[estimatedDay];

export const lastDoneLabel = (days: number | null): string =>
  days === null ? 'Not done yet' : `Last done ${days} day${days === 1 ? '' : 's'} ago`;

/** Weekly-intent progress + turn-taking hint for a suggested chore. */
export const rankingHint = (suggestion: Pick<ChoreSuggestionLike, 'intent' | 'suggestedOwner'>): string | null => {
  const parts: string[] = [];
  if (suggestion.intent && suggestion.intent.remaining > 0) parts.push(`${suggestion.intent.remaining} left this week`);
  if (suggestion.suggestedOwner) parts.push(`Your turn: ${suggestion.suggestedOwner.name}`);
  return parts.length ? parts.join(' · ') : null;
};
