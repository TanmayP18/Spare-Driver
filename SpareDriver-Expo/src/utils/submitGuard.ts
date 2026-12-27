/**
 * Single-flight guard for submit buttons. React state updates are asynchronous,
 * so a disabled button can still receive a second tap before it re-renders;
 * this guard is synchronous.
 *
 * `run` executes the task only if no other task from the same guard is in flight,
 * and always releases the guard afterwards (success or failure) so the user can retry.
 */
export type SingleFlightResult<T> = { started: true; value: T } | { started: false };

export interface SingleFlight {
  isRunning: () => boolean;
  run: <T>(task: () => Promise<T>) => Promise<SingleFlightResult<T>>;
}

export function createSingleFlight(): SingleFlight {
  let inFlight = false;
  return {
    isRunning: () => inFlight,
    run: async <T>(task: () => Promise<T>): Promise<SingleFlightResult<T>> => {
      if (inFlight) return { started: false };
      inFlight = true;
      try {
        return { started: true, value: await task() };
      } finally {
        inFlight = false;
      }
    },
  };
}

/** Synchronous lock for handlers that also show a loading state. `acquire` is false while it is held. */
export interface SubmitLock {
  acquire: () => boolean;
  release: () => void;
}

export function createSubmitLock(): SubmitLock {
  let held = false;
  return {
    acquire: () => {
      if (held) return false;
      held = true;
      return true;
    },
    release: () => {
      held = false;
    },
  };
}
