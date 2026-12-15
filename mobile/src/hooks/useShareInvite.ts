import { useCallback } from 'react';
import { Share } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useCreateInvitationMutation, type CreateInvitationRequest } from '@indy-kitty/shared';

// Creates an invitation on the backend, then opens the native share sheet with the
// link. Works for both contact and group invites (Track A, Phase 1 — no email/QR).
export const useShareInvite = () => {
  const [createInvitation, { isLoading }] = useCreateInvitationMutation();

  const shareInvite = useCallback(
    async (request: CreateInvitationRequest, message: string) => {
      try {
        const { webUrl } = await createInvitation(request).unwrap();
        await Share.share({ message: `${message}\n\n${webUrl}`, url: webUrl });
      } catch (err) {
        const apiError = (err as { data?: { error?: string } })?.data?.error;
        // A user cancelling the share sheet rejects without a `data` payload — ignore that.
        if (apiError) {
          showDialog('Could not create invite link', apiError);
        }
      }
    },
    [createInvitation]
  );

  return { shareInvite, isSharing: isLoading };
};
