import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { LANGUAGES, t, useLanguageSwitch } from '@/lib/i18n';
import { space, useColors } from '@/lib/theme';

/** Covers the whole app while a language change saves and the app reloads. */
export function LanguageSwitchOverlay() {
  const target = useLanguageSwitch();
  const colors = useColors();
  if (!target) return null;
  const name = LANGUAGES.find((option) => option.code === target)?.label ?? target;
  return (
    <View
      accessibilityRole='progressbar'
      accessibilityLabel={t('Switching to {0}…', name)}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: colors.background }]}
    >
      <ActivityIndicator size='large' color={colors.primary} />
      <Text style={{ fontSize: 15, color: colors.textMuted }}>{t('Switching to {0}…', name)}</Text>
    </View>
  );
}
