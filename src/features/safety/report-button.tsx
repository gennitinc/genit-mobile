import { useState } from 'react';
import { Text, View } from 'react-native';
import { Drawer } from '@/components/drawer';
import { Banner, Button, Field } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { space, useColors } from '@/lib/theme';
import { t, useLanguage } from '@/lib/i18n';

export function ReportButton({ kind, contentId, label = t('Report content') }: { kind: 'ai' | 'community' | 'support'; contentId: string; label?: string }) {
  useLanguage();
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const send = async () => {
    if (!details.trim()) { setError(t('Please describe the problem.')); return; }
    setBusy(true); setError('');
    try {
      await api('safety/reports', { body: { kind, contentId, reason: kind === 'support' ? 'Support request' : 'Inappropriate or unsafe content', details } });
      setSent(true);
    } catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };
  return <>
    <Button small variant='ghost' title={label} onPress={() => { setSent(false); setError(''); setOpen(true); }} />
    <Drawer visible={open} onClose={() => setOpen(false)} title={label} footer={<Button title={sent ? t('Done') : t('Send report')} loading={busy} onPress={sent ? () => setOpen(false) : send} />}>
      <View style={{ gap: space.md }}>
        {sent ? <Text style={{ color: colors.text }}>{t('Your report has been received for review. Thank you.')}</Text> : <>
          <Text style={{ color: colors.textMuted }}>{t('Tell us what is wrong. The content reference and your account contact details will be sent to Genit’s support team.')}</Text>
          <Field label={t('Details')} multiline maxLength={4000} value={details} onChangeText={setDetails} placeholder={t('Describe the issue…')} />
          <Banner message={error} />
        </>}
      </View>
    </Drawer>
  </>;
}
