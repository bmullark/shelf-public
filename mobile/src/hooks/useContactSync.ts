import { useCallback, useMemo, useState } from 'react';
import * as Contacts from 'expo-contacts';
import { useDiscoverContactsMutation, useGetContactsQuery, type User } from '@indy-kitty/shared';
import { useAppSelector } from '../store/hooks';
import {
  buildContactHashes,
  partitionDiscovered,
  type LocalContact,
  type OnShelfContact,
} from '../utils/contactDiscovery';

export type ContactSyncStatus = 'idle' | 'syncing' | 'done' | 'denied' | 'error';

export interface ContactSyncResult {
  onShelf: OnShelfContact[];
  notOnShelf: LocalContact[];
}

/** Map an expo-contacts record into the minimal shape we hash + display. */
const toLocalContact = (c: Contacts.ExistingContact): LocalContact => ({
  id: c.id ?? '',
  name: c.name || [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Unknown',
  emails: (c.emails ?? []).map((e) => e.email ?? '').filter(Boolean),
  phones: (c.phoneNumbers ?? []).map((p) => p.number ?? '').filter(Boolean),
});

/**
 * Reads the device address book, hashes each identifier, and asks the backend
 * which contacts are already on Shelf. Raw contacts never leave the device — only
 * SHA-256 digests are sent.
 */
export const useContactSync = () => {
  const [status, setStatus] = useState<ContactSyncStatus>('idle');
  const [result, setResult] = useState<ContactSyncResult>({ onShelf: [], notOnShelf: [] });

  const [discoverContacts] = useDiscoverContactsMutation();
  const { data: contactsData } = useGetContactsQuery();
  const currentUserId = useAppSelector((state) => state.auth?.user?._id);

  const existingContactUserIds = useMemo(() => {
    const set = new Set<string>();
    (contactsData?.contacts as User[] | undefined)?.forEach((c) => set.add(c._id));
    if (currentUserId) set.add(currentUserId);
    return set;
  }, [contactsData?.contacts, currentUserId]);

  const sync = useCallback(async () => {
    setStatus('syncing');
    try {
      const { status: permission } = await Contacts.requestPermissionsAsync();
      if (permission !== 'granted') {
        setStatus('denied');
        return;
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Emails, Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
      });

      const local = data.map(toLocalContact).filter((c) => c.id && (c.emails.length || c.phones.length));
      const { emailHashes, phoneHashes, hashesByContactId } = await buildContactHashes(local);

      if (emailHashes.length === 0 && phoneHashes.length === 0) {
        setResult({ onShelf: [], notOnShelf: [] });
        setStatus('done');
        return;
      }

      const { matches } = await discoverContacts({ emailHashes, phoneHashes }).unwrap();
      setResult(partitionDiscovered(local, hashesByContactId, matches, existingContactUserIds));
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }, [discoverContacts, existingContactUserIds]);

  return { status, result, sync };
};
