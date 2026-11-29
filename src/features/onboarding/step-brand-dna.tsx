import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Banner, Button, Field, Heading, Screen } from '@/components/ui';
import { radius, space } from '@/lib/theme';
import type { BrandData, SocialPlatform } from '@/lib/types';

import { Card, ColorEditor, FontPicker, LogoPicker, SocialField, SOCIALS, TagEditor } from './brand-fields';
import { t, useLanguage } from '@/lib/i18n';

type Props = {
  header: ReactNode;
  brand: BrandData;
  onChange: (patch: Partial<BrandData>) => void;
  onContinue: () => void;
  onBack: () => void;
  saving: boolean;
  error: string;
};

export function StepBrandDna({ header, brand, onChange, onContinue, onBack, saving, error }: Props) {
  useLanguage();
  const colors = brand.brandColors.length
    ? brand.brandColors
    : [brand.primaryColor, brand.secondaryColor].filter(Boolean);

  return (
    <Screen
      header={header}
      footer={
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title={t('Back')} variant='ghost' flex disabled={saving} onPress={onBack} />
          <Button title={t('Save & continue')} flex loading={saving} onPress={onContinue} />
        </View>
      }
    >
      <Heading title={t('Your brand, distilled')} subtitle={t('Review and tweak anything that doesn\'t feel right.')} />
      <Banner message={error} />

      <Card title={t('Brand')}>
        <LogoPicker uri={brand.brandLogo} onUploaded={(brandLogo) => onChange({ brandLogo })} />
        <Field
          value={brand.businessName}
          onChangeText={(businessName) => onChange({ businessName })}
          placeholder={t('Brand name')}
          autoCapitalize='words'
        />
        <Field
          value={brand.companyWebsite}
          onChangeText={(companyWebsite) => onChange({ companyWebsite })}
          placeholder='https://yoursite.com'
          keyboardType='url'
          autoCapitalize='none'
          autoCorrect={false}
        />
        <Field
          value={brand.businessBio}
          onChangeText={(businessBio) => onChange({ businessBio })}
          placeholder={t('One-line description')}
          multiline
        />
      </Card>

      {brand.screenshot ? (
        <Card title={t('Source preview')}>
          <Image
            source={{ uri: brand.screenshot }}
            contentFit='cover'
            contentPosition='top'
            style={{ height: 180, borderRadius: radius.md }}
            accessibilityLabel={t('Screenshot of your site')}
          />
        </Card>
      ) : null}

      <Card title={t('Colors')}>
        <ColorEditor
          values={colors}
          onChange={(next) =>
            onChange({ brandColors: next, primaryColor: next[0] ?? '', secondaryColor: next[1] ?? '' })
          }
        />
      </Card>

      <Card title={t('Fonts')}>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <FontPicker label={t('Headline')} value={brand.fontHeadline} onChange={(fontHeadline) => onChange({ fontHeadline })} />
          <FontPicker label={t('Body')} value={brand.fontBody} onChange={(fontBody) => onChange({ fontBody })} />
        </View>
      </Card>

      <Card title={t('About us')}>
        <Field
          value={brand.aboutUs}
          onChangeText={(aboutUs) => onChange({ aboutUs })}
          placeholder={t('What does your brand do, and for whom?')}
          multiline
        />
      </Card>

      <Card title={t('Mission')}>
        <Field
          value={brand.mission}
          onChangeText={(mission) => onChange({ mission })}
          placeholder={t('One sentence: what you do, now.')}
          multiline
        />
      </Card>

      <Card title={t('Vision')}>
        <Field
          value={brand.vision}
          onChangeText={(vision) => onChange({ vision })}
          placeholder={t('One sentence: where you\'re going.')}
          multiline
        />
      </Card>

      <Card title={t('Slogan')}>
        <Field value={brand.slogan} onChangeText={(slogan) => onChange({ slogan })} placeholder={t('A short tagline')} />
      </Card>

      <Card title={t('Values')}>
        <TagEditor
          values={brand.values}
          onChange={(values) => onChange({ values })}
          placeholder={t('Add a value (e.g. Integrity)')}
        />
      </Card>

      <Card title={t('Voice tone')}>
        <TagEditor
          values={brand.voiceTone}
          onChange={(voiceTone) => onChange({ voiceTone })}
          placeholder={t('Add a tone word')}
          max={5}
        />
      </Card>

      <Card title={t('Social profiles')}>
        {(Object.keys(SOCIALS) as SocialPlatform[]).map((platform) => (
          <SocialField
            key={platform}
            platform={platform}
            value={brand.socials[platform] ?? ''}
            onChange={(url) => onChange({ socials: { ...brand.socials, [platform]: url } })}
          />
        ))}
      </Card>
    </Screen>
  );
}
