import { groupByRoom, useGetListTemplateQuery, type Task } from '@indy-kitty/shared';

/** Household-chores lists: open items as one group per room (with its emoji), then General. Null otherwise. */
export function useRoomGroups(tasks: Task[], open: Task[]) {
  const isHousehold = tasks.some((t) => t.listTemplateType === 'household-chores');
  const { data } = useGetListTemplateQuery('household-chores', { skip: !isHousehold });
  if (!isHousehold || !data?.template) return null;
  const { rooms, general } = groupByRoom(open, data.template);
  return [
    ...rooms.map((r) => ({ key: r.key, title: `${r.icon ? `${r.icon} ` : ''}${r.name} (${r.tasks.length})`, tasks: r.tasks })),
    ...(general.length ? [{ key: 'general', title: `General (${general.length})`, tasks: general }] : []),
  ];
}
