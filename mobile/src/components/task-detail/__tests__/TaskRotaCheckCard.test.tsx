import React from 'react';
import { render, screen } from '@testing-library/react-native';
import type { Task } from '@indy-kitty/shared';
import { TaskRotaCheckCard } from '../TaskRotaCheckCard';

jest.mock('../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: 'mia' } } }) }));

const mia = { _id: 'mia', name: 'Mia Brennan' };
const finn = { _id: 'finn', name: 'Finn Brennan' };
const task = (fields: Partial<Task>) => ({ _id: 't', title: 'Task', state: 'todo', assignees: [], ...fields }) as unknown as Task;

describe('TaskRotaCheckCard', () => {
  it('says whose turn it is and who gets it next', () => {
    render(<TaskRotaCheckCard task={task({ rotation: { members: [finn, mia], turn: 1 } })} />);
    expect(screen.getByText('Your turn')).toBeTruthy();
    expect(screen.getByText(/Rota: You → Finn Brennan\. Ticking it off passes it to Finn Brennan\./)).toBeTruthy();
  });

  it('shows how the checked task is going', () => {
    render(<TaskRotaCheckCard task={task({ checkOf: { _id: 'hw', title: 'Science poster', state: 'done', assignees: [finn] } })} />);
    expect(screen.getByText('Checks “Science poster”')).toBeTruthy();
    expect(screen.getByText('Ready to check')).toBeTruthy();
  });

  it('renders nothing for an ordinary task', () => {
    const { toJSON } = render(<TaskRotaCheckCard task={task({})} />);
    expect(toJSON()).toBeNull();
  });
});
