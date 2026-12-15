import React from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useCreateTaskMutation } from '@indy-kitty/shared';
import { InlineAddRow } from './InlineAddRow';

/** "+ Add to Website": type and press return to add an item straight onto a list. Stays open for the next one. */
export const InlineAddTask: React.FC<{ listId: string; listName: string }> = ({ listId, listName }) => {
  const [createTask] = useCreateTaskMutation();
  const add = (title: string) =>
    createTask({ title, list: listId })
      .unwrap()
      .then(() => undefined)
      .catch(() => {
        showDialog('Couldn’t add it', 'Please try again.');
        throw new Error('not added');
      });
  return <InlineAddRow placeholder={`Add to ${listName}`} accessibilityLabel={`Add to ${listName}`} onAdd={add} />;
};
