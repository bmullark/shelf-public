import type { InvitationType } from '@indy-kitty/shared';

export interface InviteCopy {
  title: string;
  body: string;
  accept: string;
  signUp: string;
  canDecline: boolean;
}

/** Wording for the invite screen per invitation type. */
export function inviteCopy(type: InvitationType | undefined, inviterName: string): InviteCopy {
  switch (type) {
    case 'trainer':
      return {
        title: `${inviterName} wants to coach you`,
        body:
          "Accept to get the programmes they set for you in the app. They'll see the workouts you log on those programmes. Your own lists and plans stay private.",
        accept: 'Accept coach',
        signUp: 'Sign up to accept',
        canDecline: true,
      };
    case 'group':
      return {
        title: `${inviterName} invited you to join`,
        body: 'Accept to become a member and see the shared lists.',
        accept: 'Join group',
        signUp: 'Sign up & accept',
        canDecline: false,
      };
    default:
      return {
        title: `${inviterName} wants to connect`,
        body: 'Accept to add each other as contacts on Shelf.',
        accept: 'Accept',
        signUp: 'Sign up & accept',
        canDecline: false,
      };
  }
}
