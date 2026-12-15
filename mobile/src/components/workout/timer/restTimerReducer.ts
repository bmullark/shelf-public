export type RestTimerState =
  | { status: 'idle' }
  | { status: 'running' | 'done'; endAt: number; totalSeconds: number; label?: string };

export type RestTimerAction =
  | { type: 'start'; seconds: number; label?: string; now: number }
  | { type: 'extend'; seconds: number; now: number }
  | { type: 'finish' }
  | { type: 'clear' };

export const initialRestTimerState: RestTimerState = { status: 'idle' };

export const restTimerReducer = (state: RestTimerState, action: RestTimerAction): RestTimerState => {
  switch (action.type) {
    case 'start':
      return { status: 'running', endAt: action.now + action.seconds * 1000, totalSeconds: action.seconds, label: action.label };
    case 'extend': {
      if (state.status !== 'running') return state;
      const endAt = Math.max(action.now, state.endAt + action.seconds * 1000);
      return { ...state, endAt, totalSeconds: Math.max(1, state.totalSeconds + action.seconds) };
    }
    case 'finish':
      return state.status === 'running' ? { ...state, status: 'done' } : state;
    case 'clear':
      return initialRestTimerState;
    default:
      return state;
  }
};

/** Whole seconds left, never negative. */
export const restRemainingSeconds = (state: RestTimerState, now: number): number =>
  state.status === 'running' ? Math.max(0, Math.ceil((state.endAt - now) / 1000)) : 0;
