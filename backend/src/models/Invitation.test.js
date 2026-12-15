const mongoose = require('mongoose');
const Invitation = require('./Invitation');

const oid = () => new mongoose.Types.ObjectId();

describe('Invitation.generateToken', () => {
  it('produces url-safe tokens', () => {
    const token = Invitation.generateToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeGreaterThan(20);
  });

  it('produces unique tokens', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => Invitation.generateToken()));
    expect(tokens.size).toBe(100);
  });
});

describe('Invitation validation', () => {
  it('auto-assigns a token when none is supplied', async () => {
    const inv = new Invitation({ type: 'contact', invitedBy: oid() });
    await inv.validate();
    expect(inv.token).toBeTruthy();
  });

  it('rejects a trainer invitation without a trainerClient', async () => {
    const inv = new Invitation({ type: 'trainer', invitedBy: oid() });
    await expect(inv.validate()).rejects.toThrow(/trainerClient/);
    const ok = new Invitation({ type: 'trainer', invitedBy: oid(), trainerClient: oid() });
    await expect(ok.validate()).resolves.toBeUndefined();
  });

  it('rejects a group invitation without a group', async () => {
    const inv = new Invitation({ type: 'group', invitedBy: oid() });
    await expect(inv.validate()).rejects.toThrow(/group/i);
  });

  it('accepts a group invitation with a group', async () => {
    const inv = new Invitation({ type: 'group', invitedBy: oid(), group: oid() });
    await expect(inv.validate()).resolves.toBeUndefined();
  });

  it('defaults status to pending with a future expiry', () => {
    const inv = new Invitation({ type: 'contact', invitedBy: oid() });
    expect(inv.status).toBe('pending');
    expect(inv.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});

describe('Invitation.isRedeemable', () => {
  it('is true while pending and unexpired', () => {
    const inv = new Invitation({ type: 'contact', invitedBy: oid() });
    expect(inv.isRedeemable()).toBe(true);
  });

  it('is false once expired', () => {
    const inv = new Invitation({
      type: 'contact',
      invitedBy: oid(),
      expiresAt: new Date(Date.now() - 1000),
    });
    expect(inv.isExpired).toBe(true);
    expect(inv.isRedeemable()).toBe(false);
  });

  it('is false when already accepted, declined, or revoked', () => {
    for (const status of ['accepted', 'declined', 'revoked']) {
      const inv = new Invitation({ type: 'contact', invitedBy: oid(), status });
      expect(inv.isRedeemable()).toBe(false);
    }
  });
});
