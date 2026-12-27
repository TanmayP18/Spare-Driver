import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

const mockStore: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStore[key] ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    mockStore[key] = value;
  }),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

import { AppText } from '../src/components/AppText';
import { AppearanceCustomizationCard } from '../src/components/AppearanceCustomizationCard';
import { Logo } from '../src/components/Logo';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScheduleDateTimePicker } from '../src/components/ScheduleDateTimePicker';
import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { getQuickDateOptions } from '../src/utils/schedulePickerUtils';

const mount = async (children: React.ReactNode) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <LanguageProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </LanguageProvider>,
    );
  });
  return tree;
};

const press = (tree: renderer.ReactTestRenderer, testID: string) =>
  act(async () => {
    tree.root.find((n) => n.props.testID === testID && typeof n.props.onPress === 'function').props.onPress();
  });

const styleOf = (tree: renderer.ReactTestRenderer, text: string) =>
  StyleSheet.flatten(
    tree.root.find((n) => (n.type as unknown) === 'Text' && n.props.children === text).props.style,
  );

const settingsScreen = (
  <>
    <AppText style={{ fontSize: 20 }}>Sample</AppText>
    <PrimaryButton title="Book" onPress={() => {}} />
    <Logo />
    <AppearanceCustomizationCard />
  </>
);

it('restyles text already on screen and restores the choice after a restart', async () => {
  const tree = await mount(settingsScreen);
  expect(styleOf(tree, 'Sample')).toEqual({ fontSize: 20 });

  await press(tree, 'font-option-editorial');
  await press(tree, 'text-size-option-comfortable');
  expect(styleOf(tree, 'Sample')).toEqual({ fontSize: 21.6, fontFamily: 'Georgia' });
  expect(styleOf(tree, 'Book')).toMatchObject({ fontFamily: 'Georgia' });
  act(() => tree.unmount());

  const reopened = await mount(settingsScreen);
  expect(styleOf(reopened, 'Sample')).toEqual({ fontSize: 21.6, fontFamily: 'Georgia' });
  act(() => reopened.unmount());
});

it('picks quick dates in one tap and opens the native picker from the cards', async () => {
  const onChangeStart = jest.fn();
  const onChangeEnd = jest.fn();
  const tree = await mount(
    <ScheduleDateTimePicker
      startIso="2026-12-28"
      onChangeStart={onChangeStart}
      startLabel="Start"
      multiDay
      endIso="2026-12-30"
      onChangeEnd={onChangeEnd}
      endLabel="End"
      time={null}
      onChangeTime={() => {}}
    />,
  );
  await press(tree, 'quick-date-tomorrow');
  expect(onChangeStart).toHaveBeenCalledWith(getQuickDateOptions()[1].iso);

  await press(tree, 'schedule-end');
  const picker = tree.root.findByType('DateTimePicker' as any);
  expect(picker.props.minimumDate).toEqual(new Date(2026, 11, 28));
  act(() => picker.props.onChange({ type: 'dismissed' }, new Date(2026, 11, 31)));
  expect(onChangeEnd).not.toHaveBeenCalled();
  act(() => picker.props.onChange({ type: 'set' }, new Date(2026, 11, 31)));
  expect(onChangeEnd).toHaveBeenCalledWith('2026-12-31');
  expect(JSON.stringify(tree.toJSON())).not.toContain('2026-12-28');
  act(() => tree.unmount());
});
