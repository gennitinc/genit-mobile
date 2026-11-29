import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ConfirmDrawer, OptionsDrawer } from '@/components/drawer';
import { Card, Chip, LoadError, Loading, SectionTitle, SelectField, Toggle } from '@/components/kit';
import { Banner, Button, Field } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { localTimeZone } from '@/lib/format';
import { radius, space, useColors } from '@/lib/theme';

import { getSettings, pipelineKeys, saveSettings, type SalesAgentSettings } from './pipeline-api';
import { t, useLanguage } from '@/lib/i18n';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  useLanguage();
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setText(String(value));
  }
  return (
    <Field
      label={label}
      value={text}
      keyboardType='number-pad'
      onChangeText={setText}
      onBlur={() => {
        const parsed = Math.round(Number(text));
        const next = Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : value;
        setText(String(next));
        onChange(next);
      }}
    />
  );
}

export function PipelineSetup() {
  useLanguage();
  const colors = useColors();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: pipelineKeys.settings, queryFn: getSettings });
  const [draft, setDraft] = useState<SalesAgentSettings | null>(null);
  const [delays, setDelays] = useState('');
  const [picker, setPicker] = useState<'vertical' | 'calendar' | 'sender' | null>(null);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [copied, setCopied] = useState('');
  const [notice, setNotice] = useState('');

  // Start editing from the server's copy, and again whenever it's reloaded.
  const [loadedFrom, setLoadedFrom] = useState<SalesAgentSettings | null>(null);
  if (query.data && query.data.settings !== loadedFrom) {
    setLoadedFrom(query.data.settings);
    setDraft(query.data.settings);
    setDelays(query.data.settings.followUp.delaysHours.join(', '));
  }

  const save = useMutation({
    mutationFn: saveSettings,
    onSuccess: () => {
      setNotice('Sales agent settings saved.');
      queryClient.invalidateQueries({ queryKey: pipelineKeys.all });
    },
  });

  if (query.isLoading) return <Loading />;
  if (query.isError) return <LoadError error={query.error} onRetry={query.refetch} />;
  if (!query.data || !draft) return null;

  const data = query.data;
  const vertical = data.verticals.find((v) => v.key === draft.vertical) ?? data.verticals[0];
  const set = (patch: Partial<SalesAgentSettings>) => setDraft({ ...draft, ...patch });
  const setBooking = (patch: Partial<SalesAgentSettings['booking']>) => setDraft({ ...draft, booking: { ...draft.booking, ...patch } });

  const submit = () => {
    setNotice('');
    const delaysHours = delays
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
      .slice(0, 5);
    save.mutate({ ...draft, followUp: { ...draft.followUp, delaysHours } });
  };

  const copy = async (text: string, key: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  const snippet = `<form action="${data.formEndpoint}" method="POST">
  <input name="name" placeholder="Your name" required />
  <input name="email" type="email" placeholder="Email" />
  <input name="phone" type="tel" placeholder="Phone" />
${(vertical?.questions ?? [])
  .filter((q) => q.required)
  .slice(0, 3)
  .map((q) => `  <input name="${q.key}" placeholder="${q.label}" />`)
  .join('\n')}
  <textarea name="message" placeholder="How can we help?"></textarea>
  <input name="website" style="display:none" tabindex="-1" autocomplete="off" />
  <input type="hidden" name="redirect" value="https://YOUR-SITE.com/thank-you" />
  <button type="submit">Send</button>
</form>`;

  const capacity = data.capacity;

  return (
    <View style={{ gap: space.lg }}>
      <Banner tone='success' message={notice} />
      {save.isError ? <Banner message={errorMessage(save.error)} /> : null}

      <Card>
        <SectionTitle title={t('AI sales agent · {0} plan', capacity.plan)} />
        <Toggle
          label={t('Qualify, book and follow up automatically')}
          description={t('When off, enquiries still land in the pipeline and auto-replies only answer questions.')}
          value={draft.enabled}
          onChange={(enabled) => set({ enabled })}
        />
        {capacity.limit !== null ? (
          <Text style={{ fontSize: 13, color: colors.textMuted }}>
            {capacity.used}{' '}{t('of')}{' '}{capacity.limit}{' '}{t('leads handled this month')}
          </Text>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title={t('What counts as a qualified lead')} />
        <SelectField label={t('Industry')} value={vertical?.name} onPress={() => setPicker('vertical')} />
        <Text style={{ fontSize: 14, color: colors.text }}>{t('Qualified at score')}{' '}{draft.qualifyThreshold}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {[30, 40, 50, 60, 70, 80, 90, 100].map((score) => (
            <Chip key={score} label={String(score)} active={draft.qualifyThreshold === score} onPress={() => set({ qualifyThreshold: score })} />
          ))}
        </View>
        <Text style={{ fontSize: 13, color: colors.textMuted }}>{t('Higher means stricter. The assistant asks:')}</Text>
        {(vertical?.questions ?? []).map((q) => (
          <Text key={q.key} style={{ fontSize: 14, lineHeight: 20, color: colors.text }}>
            • {q.ask}
            {q.required ? '' : t(' (optional)')}
          </Text>
        ))}
      </Card>

      <Card>
        <SectionTitle title={t('Capture')} />
        <Toggle label={t('Chats and DMs')} description={t('Instagram, Messenger, WhatsApp, Telegram, X and LinkedIn messages.')} value={draft.captureChats} onChange={(captureChats) => set({ captureChats })} />
        <Toggle label={t('Email inboxes')} description={t('Off by default — inboxes also receive newsletters and receipts.')} value={draft.captureEmail} onChange={(captureEmail) => set({ captureEmail })} />
        <Text style={{ fontSize: 13, color: colors.textMuted }}>
          {t('Meta lead ads are captured automatically from Facebook pages connected in Plugins.')}
        </Text>
      </Card>

      <Card>
        <SectionTitle title={t('Booking{0}', vertical?.meetingName ? ` · ${vertical.meetingName}` : '')} />
        <Toggle
          label={t('Let the assistant book meetings')}
          description={t('Offers real free times from your Google Calendar once a lead is qualified.')}
          value={draft.booking.enabled}
          onChange={(enabled) => setBooking({ enabled })}
        />
        {draft.booking.enabled ? (
          data.calendars.length === 0 ? (
            <Banner message={t('Connect Google Calendar in Plugins so the assistant can see your free times.')} />
          ) : (
            <>
              <SelectField label={t('Calendar')} value={data.calendars.find((c) => c.id === draft.booking.calendarIntegrationId)?.name ?? 'Choose a calendar'} onPress={() => setPicker('calendar')} />
              <Field label={t('Meeting name')} value={draft.booking.meetingName ?? ''} onChangeText={(meetingName) => setBooking({ meetingName })} placeholder={vertical?.meetingName} />
              <Field label={t('Location (optional)')} value={draft.booking.location ?? ''} onChangeText={(location) => setBooking({ location })} placeholder={t('Address or video link')} />
              <Field label={t('Time zone')} value={draft.booking.timezone} onChangeText={(timezone) => setBooking({ timezone })} autoCapitalize='none' />
              {draft.booking.timezone !== localTimeZone() ? (
                <Button title={t('Use {0}', localTimeZone())} variant='ghost' small onPress={() => setBooking({ timezone: localTimeZone() })} />
              ) : null}
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('Start hour')} value={draft.booking.startHour} min={0} max={23} onChange={(startHour) => setBooking({ startHour })} />
                </View>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('End hour')} value={draft.booking.endHour} min={1} max={24} onChange={(endHour) => setBooking({ endHour })} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('Length (min)')} value={draft.booking.durationMinutes} min={10} max={240} onChange={(durationMinutes) => setBooking({ durationMinutes })} />
                </View>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('Gap (min)')} value={draft.booking.bufferMinutes} min={0} max={120} onChange={(bufferMinutes) => setBooking({ bufferMinutes })} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('Notice (hours)')} value={draft.booking.minNoticeHours} min={0} max={168} onChange={(minNoticeHours) => setBooking({ minNoticeHours })} />
                </View>
                <View style={{ flex: 1 }}>
                  <NumberField label={t('Days ahead')} value={draft.booking.horizonDays} min={1} max={30} onChange={(horizonDays) => setBooking({ horizonDays })} />
                </View>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: colors.text }}>{t('Days')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                {DAYS.map((label, day) => {
                  const active = draft.booking.days.includes(day);
                  return (
                    <Chip
                      key={label}
                      label={label}
                      active={active}
                      onPress={() => setBooking({ days: active ? draft.booking.days.filter((d) => d !== day) : [...draft.booking.days, day].sort() })}
                    />
                  );
                })}
              </View>
            </>
          )
        ) : null}
      </Card>

      <Card>
        <SectionTitle title={t('Follow-ups')} />
        <Toggle
          label={t('Nudge leads who go quiet')}
          description={t('Chats are only followed up inside the platform’s 24-hour messaging window.')}
          value={draft.followUp.enabled}
          onChange={(enabled) => set({ followUp: { ...draft.followUp, enabled } })}
        />
        {draft.followUp.enabled ? (
          <>
            <Field label={t('Hours between follow-ups')} value={delays} onChangeText={setDelays} placeholder='4, 20, 72' keyboardType='numbers-and-punctuation' />
            <Text style={{ fontSize: 12, color: colors.textMuted }}>{t('Comma-separated, up to 5. Email waits at least 24h.')}</Text>
            <SelectField
              label={t('Email sender for form leads')}
              value={data.emailSenders.find((s) => s.id === draft.emailIntegrationId)?.name ?? 'None'}
              onPress={() => setPicker('sender')}
            />
          </>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title={t('Website form & webhooks')} />
        <Text style={{ fontSize: 13, color: colors.textMuted }}>{t('Endpoint (POST)')}</Text>
        <Pressable accessibilityRole='button' accessibilityLabel={t('Copy endpoint')} onPress={() => copy(data.formEndpoint, 'url')} style={{ padding: space.md, borderRadius: radius.sm, backgroundColor: colors.background }}>
          <Text selectable style={{ fontFamily: 'Menlo', fontSize: 12, color: colors.text }}>
            {data.formEndpoint}
          </Text>
        </Pressable>
        <Button title={copied === 'url' ? t('Copied') : t('Copy endpoint')} variant='secondary' small onPress={() => copy(data.formEndpoint, 'url')} />
        <Text style={{ fontSize: 13, color: colors.textMuted }}>{t('Embed code')}</Text>
        <View style={{ padding: space.md, borderRadius: radius.sm, backgroundColor: colors.background }}>
          <Text selectable style={{ fontFamily: 'Menlo', fontSize: 11, lineHeight: 16, color: colors.text }}>
            {snippet}
          </Text>
        </View>
        <Button title={copied === 'snippet' ? t('Copied') : t('Copy embed code')} variant='secondary' small onPress={() => copy(snippet, 'snippet')} />
        <Button title={t('Generate a new form URL')} variant='danger' small onPress={() => setConfirmRotate(true)} />
      </Card>

      <Button title={t('Save settings')} loading={save.isPending} onPress={submit} />

      <OptionsDrawer
        visible={picker === 'vertical'}
        onClose={() => setPicker(null)}
        title={t('Industry')}
        value={draft.vertical}
        options={data.verticals.map((v) => ({ value: v.key, label: v.name }))}
        onSelect={(key) => set({ vertical: key })}
      />
      <OptionsDrawer
        visible={picker === 'calendar'}
        onClose={() => setPicker(null)}
        title={t('Calendar')}
        value={draft.booking.calendarIntegrationId}
        options={data.calendars.map((c) => ({ value: c.id, label: c.name }))}
        onSelect={(calendarIntegrationId) => setBooking({ calendarIntegrationId })}
      />
      <OptionsDrawer
        visible={picker === 'sender'}
        onClose={() => setPicker(null)}
        title={t('Email sender')}
        value={draft.emailIntegrationId ?? '__none__'}
        options={[{ value: '__none__', label: 'None' }, ...data.emailSenders.map((s) => ({ value: s.id, label: s.name, description: s.platform }))]}
        onSelect={(id) => set({ emailIntegrationId: id === '__none__' ? undefined : id })}
      />
      <ConfirmDrawer
        visible={confirmRotate}
        onClose={() => setConfirmRotate(false)}
        title={t('Generate a new form URL?')}
        message={t('Forms and webhooks using the current URL will stop working until you update them.')}
        confirmLabel={t('Generate new URL')}
        destructive
        onConfirm={() => save.mutateAsync({ rotateFormKey: true })}
      />
    </View>
  );
}
