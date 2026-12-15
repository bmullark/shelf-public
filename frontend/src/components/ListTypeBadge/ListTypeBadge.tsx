import type { ListType } from '@indy-kitty/shared';
import { Badge } from '../ui';

export const LIST_TYPE_LABELS: Record<ListType, string> = {
  standard: 'Standard',
  shopping: 'Shopping',
  workout: 'Workout',
  learning: 'Learning',
  project: 'Project',
  event: 'Event',
  household: 'Household',
  hobby: 'Hobby',
  guests: 'Guest list',
};

/** A list's type, in the theme's accent: the same look for every type, on every preset. */
export const ListTypeBadge = ({ type }: { type: ListType }) => <Badge tone="accent">{LIST_TYPE_LABELS[type]}</Badge>;
