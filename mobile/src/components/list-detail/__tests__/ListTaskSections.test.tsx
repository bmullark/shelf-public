import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import type { Task } from '@indy-kitty/shared';
import { ListTaskSections } from '../ListTaskSections';

const task = (id: string, title: string) => ({ _id: id, title }) as unknown as Task;

describe('ListTaskSections (UX audit M4)', () => {
  it('heads open tasks with "To do" so they are not read as events', () => {
    const { getByText } = render(
      <ListTaskSections
        incomplete={[task('a', 'Milk'), task('b', 'Eggs')]}
        completed={[task('c', 'Bread')]}
        renderRow={(t) => <Text key={t._id}>{t.title}</Text>}
      />,
    );
    expect(getByText('To do (2)')).toBeTruthy();
    expect(getByText('Completed (1)')).toBeTruthy();
  });
});
