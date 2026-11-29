import { Pressable, Text, View } from 'react-native';

import { Icon } from './icon';
import type { AppearancePreference } from '@/lib/appearance';
import { t, useLanguage } from '@/lib/i18n';
import { radius, space, useColors } from '@/lib/theme';

// Fixed colours: each card previews its own theme, whatever the app is showing now.
const PREVIEW = {
  light: { frame: '#F2F2F2', panel: '#FFFFFF', text: '#0A0A0A' },
  dark: { frame: '#4A4A4A', panel: '#1A1A1A', text: '#FFFFFF' },
};

const OPTIONS: { value: AppearancePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

/** A window with a panel tucked into its bottom-right corner, showing "Aa" in that theme. */
function Preview({ mode, inset }: { mode: 'light' | 'dark'; inset: `${number}%` }) {
  const p = PREVIEW[mode];
  return (
    <View style={{ flex: 1, backgroundColor: p.frame }}>
      <View
        style={{
          position: 'absolute',
          top: '32%',
          left: inset,
          right: 0,
          bottom: 0,
          backgroundColor: p.panel,
          borderTopLeftRadius: radius.md,
          paddingTop: space.md,
          paddingLeft: space.md,
        }}
      >
        <Text style={{ fontSize: 20, fontWeight: '700', color: p.text }}>Aa</Text>
      </View>
    </View>
  );
}

/** Light / Dark / System, picked by tapping a preview of each. */
export function ThemeCards({ value, onChange }: { value: AppearancePreference; onChange: (value: AppearancePreference) => void }) {
  useLanguage();
  const colors = useColors();
  return (
    <View accessibilityRole='radiogroup' style={{ flexDirection: 'row', gap: space.md }}>
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole='radio'
            accessibilityState={{ checked: selected }}
            accessibilityLabel={t(option.label)}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => ({ flex: 1, gap: space.sm, opacity: pressed ? 0.8 : 1 })}
          >
            <View
              style={{
                aspectRatio: 1.35,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                overflow: 'hidden',
                flexDirection: 'row',
              }}
            >
              {option.value === 'system' ? (
                <>
                  <Preview mode='dark' inset='30%' />
                  <Preview mode='light' inset='18%' />
                </>
              ) : (
                <Preview mode={option.value} inset='22%' />
              )}
              {selected ? (
                <View
                  style={{
                    position: 'absolute',
                    right: space.sm,
                    bottom: space.sm,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.text,
                  }}
                >
                  <Icon name='checkmark' size={16} color={colors.background} />
                </View>
              ) : null}
              {/* Drawn over the card so picking one doesn't shift the layout. */}
              <View
                pointerEvents='none'
                style={{
                  position: 'absolute',
                  top: -1,
                  left: -1,
                  right: -1,
                  bottom: -1,
                  borderRadius: radius.lg,
                  borderWidth: 3,
                  borderColor: selected ? colors.text : 'transparent',
                }}
              />
            </View>
            <Text style={{ fontSize: 15, color: colors.text }}>{t(option.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
