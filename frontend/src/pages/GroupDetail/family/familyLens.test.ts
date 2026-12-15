import { checkStatus, newCheckTask, nextTurn, rotaOrder, rotasOf, scheduleByPerson, type GroupScheduleResponse, type Task } from '@indy-kitty/shared';

const mia = { _id: 'mia', name: 'Mia Brennan' };
const finn = { _id: 'finn', name: 'Finn Brennan' };
const claire = { _id: 'claire', name: 'Claire Brennan' };
const at = (y: number, m: number, d: number, h = 17) => String(new Date(y, m, d, h).getTime());
const task = (fields: Partial<Task>) => ({ _id: 't', title: 'Task', state: 'todo', assignees: [], ...fields }) as unknown as Task;

const schedule = (fields: Partial<GroupScheduleResponse>): GroupScheduleResponse => ({
  from: '',
  to: '',
  members: [claire, mia, finn],
  lists: [],
  tasks: [],
  routines: [],
  occurrences: [],
  ...fields,
});

describe('scheduleByPerson', () => {
  it('puts each dated task in every assignee’s day, and events by who goes', () => {
    const rows = scheduleByPerson(
      schedule({
        tasks: [task({ _id: 'hw', deadline: at(2026, 11, 8), assignees: [mia] as unknown as Task['assignees'] })],
        occurrences: [
          { start: new Date(2026, 11, 9, 16).toISOString(), status: 'scheduled', event: { _id: 'piano', title: 'Piano', assignees: ['mia', 'claire'] } },
          { start: new Date(2026, 11, 10, 16).toISOString(), status: 'cancelled', event: { _id: 'piano', title: 'Piano', assignees: ['mia'] } },
        ] as unknown as GroupScheduleResponse['occurrences'],
      })
    );
    const [c, m, f] = rows;
    expect(m.days['2026-12-08'].tasks.map((t) => t._id)).toEqual(['hw']);
    expect(m.days['2026-12-09'].occurrences).toHaveLength(1);
    expect(c.days['2026-12-09'].occurrences).toHaveLength(1);
    expect(m.days['2026-12-10']).toBeUndefined();
    expect(f.days).toEqual({});
  });

  it('files routines under whoever does them now', () => {
    const rows = scheduleByPerson(schedule({ routines: [task({ _id: 'cat', assignees: ['finn'] as unknown as Task['assignees'] })] }));
    expect(rows[2].routines.map((t) => t._id)).toEqual(['cat']);
  });
});

describe('rotas', () => {
  const bins = task({ _id: 'bins', rotation: { members: [mia, finn, claire], turn: 1 } });

  it('finds rotas and orders people from whoever’s turn it is', () => {
    expect(rotasOf([bins, task({ _id: 'cat' })]).map((t) => t._id)).toEqual(['bins']);
    expect(rotaOrder(bins.rotation!).map((p) => p._id)).toEqual(['finn', 'claire', 'mia']);
  });

  it('skips to the next person as ids, wrapping round', () => {
    expect(nextTurn(bins.rotation!)).toEqual({ members: ['mia', 'finn', 'claire'], turn: 2 });
    expect(nextTurn({ members: ['a', 'b'], turn: 1 }).turn).toBe(0);
  });
});

describe('checks', () => {
  const homework = task({ _id: 'hw', title: 'Maths worksheet', list: 'homework', deadline: '123', assignees: [mia] as unknown as Task['assignees'] });

  it('waits for the child, then is ready, then checked', () => {
    const check = (childState: string, state = 'todo') => task({ state: state as Task['state'], checkOf: { _id: 'hw', title: 'Maths', state: childState as Task['state'], assignees: [mia] } });
    expect(checkStatus(check('todo'))).toBe('waiting');
    expect(checkStatus(check('done'))).toBe('ready');
    expect(checkStatus(check('done', 'done'))).toBe('checked');
    expect(checkStatus(homework)).toBeNull();
  });

  it('drafts a check for the parent on the same list and due date', () => {
    expect(newCheckTask(homework, 'claire')).toEqual({
      title: 'Check Mia’s Maths worksheet',
      list: 'homework',
      deadline: '123',
      assignees: ['claire'],
      checkOf: 'hw',
    });
  });
});

describe('scheduleDayBuckets', () => {
  it('puts the group’s things on their days, titled with who does them', async () => {
    const { scheduleDayBuckets } = await import('@indy-kitty/shared');
    const buckets = scheduleDayBuckets(
      schedule({
        tasks: [task({ _id: 'hw', title: 'Maths', deadline: at(2026, 11, 8), assignees: [mia] as unknown as Task['assignees'] })],
        occurrences: [
          { start: new Date(2026, 11, 9, 16).toISOString(), status: 'scheduled', event: { _id: 'piano', title: 'Piano', assignees: ['mia', 'claire', 'stranger'] } },
        ] as unknown as GroupScheduleResponse['occurrences'],
      })
    );
    expect(buckets['2026-12-08'].tasks[0].title).toBe('Maths · Mia');
    expect(buckets['2026-12-09'].occurrences[0].event.title).toBe('Piano · Mia & Claire');
  });
});
