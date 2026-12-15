import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DEFAULT_TASK_FILTERS, DEFAULT_TASK_SORT, type TaskSort, type TaskSortKey, type TaskTableFilters } from '@indy-kitty/shared';

const STATES: TaskTableFilters['state'][] = ['open', 'all', 'todo', 'in_progress', 'done'];
const SORT_KEYS: TaskSortKey[] = ['title', 'list', 'state', 'deadline'];

/** `/tasks` filters and sort, read from and written to the URL so a view can be bookmarked or shared. */
export function useTaskTableParams() {
  const [params, setParams] = useSearchParams();

  const { filters, sort } = useMemo(() => {
    const state = params.get('state') as TaskTableFilters['state'];
    const sortKey = params.get('sort') as TaskSortKey;
    return {
      filters: {
        q: params.get('q') ?? '',
        state: STATES.includes(state) ? state : DEFAULT_TASK_FILTERS.state,
        list: params.get('list'),
        mine: params.get('mine') === '1',
      } as TaskTableFilters,
      sort: (SORT_KEYS.includes(sortKey)
        ? { key: sortKey, dir: params.get('dir') === 'desc' ? 'desc' : 'asc' }
        : DEFAULT_TASK_SORT) as TaskSort,
    };
  }, [params]);

  const write = (entries: Record<string, string | null>) =>
    setParams(
      (p) => {
        for (const [k, v] of Object.entries(entries)) {
          if (v) p.set(k, v);
          else p.delete(k);
        }
        return p;
      },
      { replace: true },
    );

  const setFilters = (patch: Partial<TaskTableFilters>) => {
    const next = { ...filters, ...patch };
    write({
      q: next.q || null,
      state: next.state === DEFAULT_TASK_FILTERS.state ? null : next.state,
      list: next.list,
      mine: next.mine ? '1' : null,
    });
  };

  /** Clicking the sorted column flips its direction; another column sorts ascending. */
  const toggleSort = (key: TaskSortKey) => {
    const dir = sort.key === key && sort.dir === 'asc' ? 'desc' : 'asc';
    write({ sort: key, dir: dir === 'desc' ? 'desc' : null });
  };

  const isFiltered = filters.q !== '' || filters.state !== DEFAULT_TASK_FILTERS.state || filters.list !== null || filters.mine;
  const clearFilters = () => write({ q: null, state: null, list: null, mine: null });

  return { filters, sort, setFilters, toggleSort, isFiltered, clearFilters };
}
