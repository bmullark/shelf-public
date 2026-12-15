import React from 'react';
import { OneOffEventFields } from '../event-form/OneOffEventFields';
import { useListForm } from './ListFormContext';

/** Editing an event from the list wizard: its name, description and times. (A new event goes on to
 *  the event form after the wizard's first page.) */
export const EventListDetails: React.FC = () => {
  const form = useListForm();
  const { name, description, parentId, patch } = form;
  const times = { deadline: form.deadline, endsAt: form.endsAt, startTime: form.startTime, endTime: form.endTime, allDay: form.allDay };

  return (
    <OneOffEventFields
      value={{ name, description, listId: parentId, times }}
      onChange={(p) =>
        patch({
          ...(p.name !== undefined && { name: p.name }),
          ...(p.description !== undefined && { description: p.description }),
          ...(p.listId !== undefined && { parentId: p.listId }),
          ...p.times,
        })
      }
    />
  );
};
