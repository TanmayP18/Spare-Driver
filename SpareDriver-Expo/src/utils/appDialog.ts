/**
 * Imperative V2 dialog engine.
 *
 * A themed drop-in replacement for `Alert.alert`: any screen, service or
 * callback can call `showAppDialog(...)` / `appAlert(...)` without local
 * modal state. A single `<AppDialogHost />` mounted at the app root
 * subscribes to this store and renders the active dialog.
 *
 * Dialogs are FIFO-queued: a dialog raised while another is open is shown
 * once the current one closes, never dropped.
 */

export type AppDialogVariant = 'info' | 'success' | 'warning' | 'danger' | 'confirm';

export type AppDialogButtonStyle = 'default' | 'cancel' | 'destructive';

export type AppDialogButton = {
  text: string;
  onPress?: () => void;
  style?: AppDialogButtonStyle;
};

export type AppDialogOptions = {
  title: string;
  message?: string;
  variant?: AppDialogVariant;
  buttons?: AppDialogButton[];
  cancelable?: boolean;
};

/** A normalized dialog as delivered to subscribers. */
export type ActiveAppDialog = {
  id: number;
  title: string;
  message?: string;
  variant: AppDialogVariant;
  /**
   * Always at least one button. A button with empty `text` is the
   * auto-generated default; the renderer labels it with `t('ok')`.
   */
  buttons: AppDialogButton[];
  cancelable: boolean;
};

export type AppDialogListener = (dialog: ActiveAppDialog | null) => void;

let nextId = 1;
let current: ActiveAppDialog | null = null;
let queue: ActiveAppDialog[] = [];
const listeners = new Set<AppDialogListener>();

const emit = () => {
  // Copy first so listeners can unsubscribe while being notified.
  Array.from(listeners).forEach((listener) => listener(current));
};

/** `destructive` → danger, cancel + another action → confirm, otherwise info. */
export const inferAppDialogVariant = (buttons: AppDialogButton[] | undefined): AppDialogVariant => {
  const list = buttons ?? [];
  if (list.some((b) => b.style === 'destructive')) {
    return 'danger';
  }
  if (list.length >= 2 && list.some((b) => b.style === 'cancel')) {
    return 'confirm';
  }
  return 'info';
};

export const normalizeAppDialog = (options: AppDialogOptions): ActiveAppDialog => {
  const buttons: AppDialogButton[] =
    options.buttons && options.buttons.length > 0
      ? options.buttons.map((b) => ({ ...b, style: b.style ?? 'default' }))
      : [{ text: '', style: 'default' }];

  return {
    id: nextId++,
    title: options.title,
    message: options.message,
    variant: options.variant ?? inferAppDialogVariant(options.buttons),
    buttons,
    // Single acknowledgement dialogs can be tapped away; choices must be made explicitly.
    cancelable: options.cancelable ?? buttons.length === 1,
  };
};

export function showAppDialog(options: AppDialogOptions): void {
  const dialog = normalizeAppDialog(options);
  if (current) {
    queue.push(dialog);
    return;
  }
  current = dialog;
  emit();
}

/** `Alert.alert`-shaped shorthand. */
export function appAlert(
  title: string,
  message?: string,
  buttons?: AppDialogButton[],
  options?: { variant?: AppDialogVariant; cancelable?: boolean },
): void {
  showAppDialog({
    title,
    message,
    buttons,
    variant: options?.variant,
    cancelable: options?.cancelable,
  });
}

/** Subscribe to the active dialog. The listener is called immediately with the current state. */
export function subscribeAppDialog(listener: AppDialogListener): () => void {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentAppDialog(): ActiveAppDialog | null {
  return current;
}

/**
 * Which button a backdrop tap / Android back press should resolve to, or
 * `null` when the dialog must not be dismissed that way. A single-button
 * dialog resolves to its only button and a multi-button dialog to its
 * cancel button, so callbacks wired to "OK" / "Cancel" still run.
 */
export const resolveBackdropButtonIndex = (dialog: ActiveAppDialog): number | null => {
  if (!dialog.cancelable) {
    return null;
  }
  if (dialog.buttons.length === 1) {
    return 0;
  }
  const cancelIndex = dialog.buttons.findIndex((b) => b.style === 'cancel');
  return cancelIndex >= 0 ? cancelIndex : -1;
};

/**
 * Close the active dialog, advance the queue, then run the chosen button's
 * `onPress`. Closing first means a dialog raised inside `onPress` is queued
 * behind whatever was already waiting, and is shown cleanly.
 *
 * @param buttonIndex index into the active dialog's buttons; omit (or -1) to close without a callback.
 * @param dialogId    optional guard: only dismiss if this dialog is still the active one.
 */
export function dismissCurrentDialog(buttonIndex?: number, dialogId?: number): void {
  const closing = current;
  if (!closing || (dialogId !== undefined && closing.id !== dialogId)) {
    return;
  }
  current = queue.shift() ?? null;
  emit();

  const button =
    buttonIndex !== undefined && buttonIndex >= 0 ? closing.buttons[buttonIndex] : undefined;
  button?.onPress?.();
}

/** Test helper: clear all state and listeners. */
export function resetAppDialogQueue(): void {
  current = null;
  queue = [];
  listeners.clear();
  nextId = 1;
}
