import { useSearchParams } from 'react-router-dom';
import type { List } from '@indy-kitty/shared';

export type ListLayout = 'list' | 'board';

/** List types whose items move through to do → in progress → done. */
export const BOARD_LIST_TYPES: List['type'][] = ['project', 'standard', 'household', 'hobby'];

/** `?view=board|list`; projects open on the board, other board-capable lists on the list. */
export function useListLayout(type: List['type']): [ListLayout | null, (layout: ListLayout) => void] {
  const [params, setParams] = useSearchParams();
  if (!BOARD_LIST_TYPES.includes(type)) return [null, () => undefined];
  const fromUrl = params.get('view');
  const layout: ListLayout = fromUrl === 'board' || fromUrl === 'list' ? fromUrl : type === 'project' ? 'board' : 'list';
  const setLayout = (next: ListLayout) =>
    setParams(
      (p) => {
        p.set('view', next);
        return p;
      },
      { replace: true },
    );
  return [layout, setLayout];
}
