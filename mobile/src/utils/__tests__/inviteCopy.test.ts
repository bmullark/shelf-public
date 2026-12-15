import { inviteCopy } from '../inviteCopy';

describe('inviteCopy', () => {
  it('explains what a coach can see and allows declining', () => {
    const copy = inviteCopy('trainer', 'Jordan');
    expect(copy.title).toBe('Jordan wants to coach you');
    expect(copy.body).toMatch(/stay private/);
    expect(copy.canDecline).toBe(true);
  });

  it('keeps group and contact wording', () => {
    expect(inviteCopy('group', 'Sam').accept).toBe('Join group');
    expect(inviteCopy('contact', 'Sam').title).toBe('Sam wants to connect');
    expect(inviteCopy(undefined, 'Sam').canDecline).toBe(false);
  });
});
