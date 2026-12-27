import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Bell } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useUnreadNotificationCount } from '../hooks/useUnreadNotificationCount';
import { theme } from '../theme';

interface Props {
  onPress: () => void;
}

/** Top-right header bell with a live unread badge (hidden at 0, capped at "9+"). */
export const NotificationBellButton: React.FC<Props> = ({ onPress }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const count = useUnreadNotificationCount();
  const label = count > 9 ? '9+' : String(count);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={theme.hitSlop}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${t('notifications')}, ${label}` : t('notifications')}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.surfaceSunken : 'transparent' },
      ]}
    >
      <Bell size={22} color={colors.textPrimary} strokeWidth={2} />
      {count > 0 && (
        <View
          style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.surface }]}
          pointerEvents="none"
        >
          <Text style={[styles.badgeText, theme.tabularNums, { color: colors.textOnDanger }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, fontWeight: '700', lineHeight: 12 },
});
