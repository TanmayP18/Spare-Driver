import {
  ActiveAppDialog,
  appAlert,
  dismissCurrentDialog,
  getCurrentAppDialog,
  inferAppDialogVariant,
  resetAppDialogQueue,
  resolveBackdropButtonIndex,
  showAppDialog,
  subscribeAppDialog,
} from '../src/utils/appDialog';

describe('appDialog engine', () => {
  beforeEach(() => {
    resetAppDialogQueue();
  });

  it('notifies subscribers immediately and when a dialog is shown', () => {
    const seen: Array<ActiveAppDialog | null> = [];
    const unsubscribe = subscribeAppDialog((d) => seen.push(d));
    expect(seen).toEqual([null]);

    showAppDialog({ title: 'Hello', message: 'World', variant: 'success' });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toMatchObject({ title: 'Hello', message: 'World', variant: 'success' });

    unsubscribe();
    dismissCurrentDialog();
    expect(seen).toHaveLength(2);
  });

  it('adds a default button (labelled by the renderer) when none are given', () => {
    appAlert('Title', 'Body');
    const d = getCurrentAppDialog()!;
    expect(d.buttons).toEqual([{ text: '', style: 'default' }]);
    expect(d.variant).toBe('info');
    expect(d.cancelable).toBe(true);
  });

  it('infers variants from buttons, and an explicit variant wins', () => {
    expect(inferAppDialogVariant(undefined)).toBe('info');
    expect(inferAppDialogVariant([{ text: 'OK' }])).toBe('info');
    expect(
      inferAppDialogVariant([
        { text: 'No', style: 'cancel' },
        { text: 'Yes' },
      ]),
    ).toBe('confirm');
    expect(
      inferAppDialogVariant([
        { text: 'No', style: 'cancel' },
        { text: 'Delete', style: 'destructive' },
      ]),
    ).toBe('danger');

    appAlert('T', 'M', [{ text: 'No', style: 'cancel' }, { text: 'Go' }], { variant: 'success' });
    const d = getCurrentAppDialog()!;
    expect(d.variant).toBe('success');
    // Multi-button dialogs require an explicit choice by default.
    expect(d.cancelable).toBe(false);
    expect(resolveBackdropButtonIndex(d)).toBeNull();
  });

  it('queues dialogs FIFO without dropping any', () => {
    appAlert('one');
    appAlert('two');
    appAlert('three');
    const order: string[] = [];
    while (getCurrentAppDialog()) {
      order.push(getCurrentAppDialog()!.title);
      dismissCurrentDialog(0);
    }
    expect(order).toEqual(['one', 'two', 'three']);
  });

  it('closes before calling onPress, so chained dialogs queue behind waiting ones', () => {
    const calls: string[] = [];
    appAlert('first', undefined, [
      { text: 'Cancel', style: 'cancel', onPress: () => calls.push('cancel') },
      {
        text: 'Go',
        onPress: () => {
          calls.push(`go while current=${getCurrentAppDialog()?.title}`);
          appAlert('chained');
        },
      },
    ]);
    appAlert('waiting');

    dismissCurrentDialog(1);
    expect(calls).toEqual(['go while current=waiting']);
    expect(getCurrentAppDialog()!.title).toBe('waiting');

    dismissCurrentDialog(0);
    expect(getCurrentAppDialog()!.title).toBe('chained');
    dismissCurrentDialog(0);
    expect(getCurrentAppDialog()).toBeNull();
  });

  it('ignores a stale dismissal and resolves backdrop taps to the right button', () => {
    const onPress = jest.fn();
    appAlert('A', undefined, [{ text: 'OK', onPress }]);
    const a = getCurrentAppDialog()!;
    expect(resolveBackdropButtonIndex(a)).toBe(0);

    dismissCurrentDialog(0, a.id + 99);
    expect(getCurrentAppDialog()!.id).toBe(a.id);
    expect(onPress).not.toHaveBeenCalled();

    dismissCurrentDialog(0, a.id);
    dismissCurrentDialog(0, a.id);
    expect(onPress).toHaveBeenCalledTimes(1);

    appAlert('B', undefined, [{ text: 'Go' }, { text: 'No', style: 'cancel' }], { cancelable: true });
    expect(resolveBackdropButtonIndex(getCurrentAppDialog()!)).toBe(1);
  });
});
