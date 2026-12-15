import { Search } from 'lucide-react';
import { TASK_STATE_LABELS, type List, type TaskTableFilters } from '@indy-kitty/shared';
import { Checkbox, ChipGroup, Input, Select } from '../../components/ui';
import { useTaskTableParams } from './useTaskTableParams';
import styles from './TaskTable.module.css';

const STATE_OPTIONS: { value: TaskTableFilters['state']; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'todo', label: TASK_STATE_LABELS.todo },
  { value: 'in_progress', label: TASK_STATE_LABELS.in_progress },
  { value: 'done', label: TASK_STATE_LABELS.done },
  { value: 'all', label: 'All' },
];

export const TaskFilters = ({ lists }: { lists: Pick<List, '_id' | 'name'>[] }) => {
  const { filters, setFilters } = useTaskTableParams();
  return (
    <div className={styles.toolbar}>
      <label className={styles.search}>
        <Search size={14} aria-hidden />
        <Input
          type="search"
          placeholder="Search tasks or lists"
          aria-label="Search tasks"
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value })}
        />
      </label>
      <ChipGroup label="State" options={STATE_OPTIONS} value={filters.state} onChange={(state) => setFilters({ state })} />
      <Select aria-label="List" value={filters.list ?? ''} onChange={(e) => setFilters({ list: e.target.value || null })}>
        <option value="">All lists</option>
        {lists.map((l) => (
          <option key={l._id} value={l._id}>
            {l.name}
          </option>
        ))}
      </Select>
      <Checkbox label="Assigned to me" checked={filters.mine} onChange={(e) => setFilters({ mine: e.target.checked })} />
    </div>
  );
};
