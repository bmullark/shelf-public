jest.mock('./notificationService', () => ({ createNotification: jest.fn() }));

const { recapMessage } = require('./circleRecap');

describe('recapMessage', () => {
  it('says what came and went, warmly', () => {
    expect(recapMessage({ cheersReceived: 7, cheersGiven: 4, notesReceived: 2, moments: 1 }))
      .toBe('Your circle cheered you 7 times; you cheered others 4 times; 2 notes and nudges came your way; one moment to celebrate.');
  });

  it('starts with whatever there is and says "once"', () => {
    expect(recapMessage({ cheersReceived: 0, cheersGiven: 1, notesReceived: 0, moments: 0 })).toBe('You cheered others once.');
  });

  it('is empty when nothing happened', () => {
    expect(recapMessage({ cheersReceived: 0, cheersGiven: 0, notesReceived: 0, moments: 0 })).toBe('');
  });
});
