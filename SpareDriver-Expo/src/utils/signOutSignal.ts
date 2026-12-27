/**
 * Lets the app close its signed-in screens just before the session ends. Firestore listeners that
 * are still open when the token is revoked fail with permission-denied.
 */
type Listener = () => void;

/** Time for React to unmount the screens and for the native listeners to detach. */
const UNMOUNT_WAIT_MS = 200;

const listeners = new Set<Listener>();

export const onBeforeSignOut = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const announceSignOut = async (): Promise<void> => {
  if (listeners.size === 0) return;
  listeners.forEach((listener) => listener());
  await new Promise<void>((resolve) => setTimeout(resolve, UNMOUNT_WAIT_MS));
};
