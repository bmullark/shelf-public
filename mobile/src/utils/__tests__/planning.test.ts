import { commitmentDayLabel, lastDoneLabel, rankingHint } from '@indy-kitty/shared';

describe('planning labels', () => {
  it('labels the pencilled-in day, or any day', () => {
    expect(commitmentDayLabel(2)).toBe('Tue');
    expect(commitmentDayLabel(0)).toBe('Sun');
    expect(commitmentDayLabel(null)).toBe('Any day');
  });

  it('says when a chore was last done', () => {
    expect(lastDoneLabel(null)).toBe('Not done yet');
    expect(lastDoneLabel(1)).toBe('Last done 1 day ago');
    expect(lastDoneLabel(4)).toBe('Last done 4 days ago');
  });

  it('combines weekly progress and whose turn it is', () => {
    expect(rankingHint({ intent: null, suggestedOwner: null })).toBeNull();
    expect(
      rankingHint({
        intent: { targetCount: 3, completedThisWeek: 1, remaining: 2 },
        suggestedOwner: { _id: 'u', name: 'Chiara' },
      })
    ).toBe('2 left this week · Your turn: Chiara');
  });
});
