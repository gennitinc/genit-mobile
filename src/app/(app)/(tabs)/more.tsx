import { GenitMark } from '@/components/genit-mark';
import { Icon } from '@/components/icon';
import { useTabBarSpace } from '@/components/glass-tab-bar';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ConfirmDrawer, Drawer, OptionsDrawer } from '@/components/drawer';
import { ThemeCards } from '@/components/theme-cards';
import { SectionDivider } from '@/components/section-divider';
import { type IconName, OrgLogo, Page, Row, SectionTitle } from '@/components/kit';
import { useAuth } from '@/features/auth/auth-context';
import { currentOrganization, useOrganizations } from '@/features/orgs/orgs-api';
import { type AppearancePreference, setAppearance, useAppearancePreference } from '@/lib/appearance';
import { radius, space, useColors } from '@/lib/theme';
import { LANGUAGES, locale, setLanguage, t, type Language, useLanguage } from '@/lib/i18n';
import { showToast } from '@/components/toast';

const SECTIONS: { title: string; subtitle: string; icon: IconName; href: Href; genit?: boolean }[] = [
  { title: 'Chat with Genit', subtitle: 'Ask, create and automate with AI agents', icon: 'sparkles-outline', href: '/chat', genit: true },
  { title: 'Pipeline', subtitle: 'Leads, bookings and your AI sales agent', icon: 'funnel-outline', href: '/pipeline' },
  { title: 'Campaigns', subtitle: 'Plans, outreach and results', icon: 'megaphone-outline', href: '/campaigns' },
  { title: 'Automation', subtitle: 'Workflows that run on their own', icon: 'git-network-outline', href: '/automation' },
  { title: 'Media library', subtitle: 'Uploads and generated media', icon: 'images-outline', href: '/library' },
  { title: 'Community', subtitle: 'Designs other creators published', icon: 'people-outline', href: '/community' },
  { title: 'Plugins', subtitle: 'Connected accounts and channels', icon: 'extension-puzzle-outline', href: '/plugins' },
  { title: 'History', subtitle: 'Your chats with Genit', icon: 'time-outline', href: '/history' },
  { title: 'Brand identity', subtitle: 'Logo, colors and voice Genit applies', icon: 'color-palette-outline', href: '/brand' },
  { title: 'Creator', subtitle: 'Earn by referring paid plans', icon: 'gift-outline', href: '/creator' },
];

const APPEARANCE: { value: AppearancePreference; label: string; description: string; icon: IconName }[] = [
  { value: 'system', label: 'System', description: 'Match your phone’s light or dark setting', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Light', description: 'Always light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', description: 'Always dark', icon: 'moon-outline' },
];

export default function MoreScreen() {
  const language = useLanguage();
  const colors = useColors();
  const tabBarSpace = useTabBarSpace();
  // Softer than body text, so the icons don't compete with the labels.
  const iconColor = colors.textMuted;
  const { user, signOut, closeAccount } = useAuth();
  const org = currentOrganization(user);
  const organizations = useOrganizations();
  const [confirm, setConfirm] = useState<'signOut' | 'delete' | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  // Saved to the account first, then the whole app reloads in the new language
  // (a full-screen overlay shows meanwhile).
  const chooseLanguage = (next: Language) => {
    setLanguage(next).catch(() => {
      showToast(t('Couldn’t change the language. Check your connection and try again.'), 'cloud-offline-outline');
    });
  };
  const currentLanguage = LANGUAGES.find((option) => option.code === language) ?? LANGUAGES[0];
  const appearance = useAppearancePreference();
  const currentAppearance = APPEARANCE.find((option) => option.value === appearance) ?? APPEARANCE[0];

  return (
    <Page title={t('More')}>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabBarSpace, gap: space.lg }}>
        <View style={{ paddingHorizontal: space.page, gap: space.md }}>
          <Pressable
            accessibilityRole='button'
            accessibilityHint={t('Switch or create organizations')}
            onPress={() => router.push('/organizations')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: pressed ? colors.surfacePressed : colors.surface })}
          >
            <OrgLogo uri={org?.businessLogo || user?.userdp} name={org?.businessName || user?.username} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>
                {org?.businessName ?? t('Your workspace')}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 14, color: colors.textMuted }}>
                {user?.email}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>{t('Switch')}</Text>
              <Icon name='chevron-forward' size={16} color={colors.primary} />
            </View>
          </Pressable>
        </View>

        <SectionDivider />

        <View>
          <View style={{ paddingHorizontal: space.page, paddingBottom: space.xs }}>
            <SectionTitle title={t('Workspace')} />
          </View>
          {SECTIONS.map((section, index) => (
            <View key={section.title}>
              {index ? <RowDivider /> : null}
              <Row
                spacious
                title={section.title}
                subtitle={section.subtitle}
                leading={section.genit ? <GenitMark size={24} /> : <Icon name={section.icon} size={22} color={iconColor} />}
                onPress={() => router.push(section.href)}
              />
            </View>
          ))}
        </View>

        <SectionDivider />

        <View>
          <View style={{ paddingHorizontal: space.page, paddingBottom: space.xs }}>
            <SectionTitle title={t('Account')} />
          </View>
          <Row
            spacious
            title={t('Organizations')}
            subtitle={(organizations.data?.length ?? 0) > 1 ? t('{0} organizations · switch or create', organizations.data?.length) : t('Switch or create organizations')}
            leading={<Icon name='swap-horizontal' size={22} color={iconColor} />}
            onPress={() => router.push('/organizations')}
          />
          <RowDivider />
          <Row
            spacious
            title={t('Billing')}
            subtitle={t('{0} plan · {1} credits', user?.userPlan || 'Basic', (user?.creditsRemaining ?? 0).toLocaleString(locale()))}
            leading={<Icon name='card-outline' size={22} color={iconColor} />}
            onPress={() => router.push('/billing')}
          />
          <RowDivider />
          <Row
            spacious
            title={t('Appearance')}
            subtitle={currentAppearance.label}
            leading={<Icon name={currentAppearance.icon} size={22} color={iconColor} />}
            onPress={() => setThemeOpen(true)}
          />
          <RowDivider />
          <Row
            spacious
            title={t('Language')}
            subtitle={currentLanguage.label}
            leading={<Flag emoji={currentLanguage.flag} />}
            onPress={() => setLanguageOpen(true)}
          />
          <RowDivider />
          <Row spacious title={t('Sign out')} leading={<Icon name='log-out-outline' size={22} color={iconColor} />} onPress={() => setConfirm('signOut')} />
          <RowDivider />
          <Row
            spacious
            title={t('Delete account')}
            destructive
            leading={<Icon name='trash-outline' size={22} color={colors.danger} style={{ opacity: 0.8 }} />}
            onPress={() => setConfirm('delete')}
          />
        </View>
      </ScrollView>

      <Drawer visible={themeOpen} onClose={() => setThemeOpen(false)} title={t('Appearance')}>
        <ThemeCards value={appearance} onChange={setAppearance} />
      </Drawer>
      <OptionsDrawer
        visible={languageOpen}
        onClose={() => setLanguageOpen(false)}
        title={t('Language')}
        value={language}
        options={LANGUAGES.map((option) => ({
          value: option.code,
          // Each language in its own name, so it can be found in any language.
          label: option.label,
          verbatim: true,
          icon: <Flag emoji={option.flag} />,
          description: language === 'en' ? undefined : t(option.english),
        }))}
        onSelect={chooseLanguage}
      />
      <ConfirmDrawer
        visible={confirm === 'signOut'}
        onClose={() => setConfirm(null)}
        title={t('Sign out?')}
        message={t('You’ll need to sign in again to use Genit on this device.')}
        confirmLabel={t('Sign out')}
        onConfirm={signOut}
      />
      <ConfirmDrawer
        visible={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title={t('Delete your account?')}
        message={t('This permanently deletes your account and uploaded files. It can’t be undone.')}
        confirmLabel={t('Delete account')}
        destructive
        onConfirm={closeAccount}
      />
    </Page>
  );
}

/** A hairline between rows in a section, inset to line up with the labels. */
function RowDivider() {
  useLanguage();
  const colors = useColors();
  return <View style={{ height: 1, marginLeft: space.page + 22 + space.md, marginRight: space.page, backgroundColor: colors.border, opacity: 0.3 }} />;
}

/** A language's flag, sized to sit where the row icons do. */
function Flag({ emoji }: { emoji: string }) {
  return (
    <Text accessible={false} style={{ fontSize: 20, width: 22, textAlign: 'center' }}>
      {emoji}
    </Text>
  );
}
