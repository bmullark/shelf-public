import type { ListTemplate, RoomGroup, Task } from '../types';

/** Household-chores tasks grouped by the template's rooms; unmatched → general. */
export const groupByRoom = (tasks: Task[], template: Pick<ListTemplate, 'rooms' | 'suggestedTasks'>) => {
  const keyToRoom = new Map<string, string>();
  template.suggestedTasks.forEach((st) => {
    if (st.room) keyToRoom.set(st.key, st.room);
  });

  const buckets = new Map<string, Task[]>();
  const general: Task[] = [];
  for (const task of tasks) {
    const roomKey = task.listTemplateTaskKey ? keyToRoom.get(task.listTemplateTaskKey) : undefined;
    if (roomKey) {
      if (!buckets.has(roomKey)) buckets.set(roomKey, []);
      buckets.get(roomKey)!.push(task);
    } else {
      general.push(task);
    }
  }

  const rooms: RoomGroup[] = template.rooms
    .filter((room) => (buckets.get(room.key) ?? []).length > 0)
    .map((room) => ({ key: room.key, name: room.name, icon: room.icon, tasks: buckets.get(room.key)! }));
  return { rooms, general };
};
