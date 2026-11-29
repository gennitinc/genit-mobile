import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';

import { Banner, Button, Heading, OtpInput, PasswordField, Screen, type TextInputRef, TextLink } from '@/components/ui';
import { MIN_PASSWORD_LENGTH, passwordError } from '@/features/auth/validation';
import { useResendCooldown } from '@/features/auth/use-resend-cooldown';
import { api, errorMessage } from '@/lib/api';
import { t, useLanguage } from '@/lib/i18n';

export default function ResetPasswordScreen() {
  useLanguage();
  const { email } = useLocalSearchParams<{ email: string }>();
  const confirmInput = useRef<TextInputRef>(null);
  const [step, setStep] = useState<'code' | 'password'>('code');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const resend = useResendCooldown();

  const verifyCode = async (value: string) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api('auth/verifypasswordresetoken', { body: { token: value } });
      setStep('password');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const handleCode = (value: string) => {
    setCode(value);
    if (value.length === 6 && !busy) void verifyCode(value);
  };

  const resendCode = () =>
    resend.run(async () => {
      setError('');
      setNotice('');
      try {
        await api('auth/forgot-password', { body: { email } });
        setCode('');
        setNotice(t('A new reset code is on its way.'));
      } catch (caught) {
        setError(errorMessage(caught));
        throw caught;
      }
    });

  const updatePassword = async () => {
    const invalid = {
      password: passwordError(password),
      confirm: password === confirm ? undefined : 'Passwords do not match',
    };
    setErrors(invalid);
    setError('');
    if (invalid.password || invalid.confirm) return;
    setBusy(true);
    try {
      await api('auth/updatepassword', { body: { token: code, newPassword: password } });
      router.dismissAll();
      router.replace({
        pathname: '/sign-in',
        params: { notice: 'Password updated. Sign in with your new password.' },
      });
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  };

  if (step === 'code') {
    return (
      <Screen underHeader>
        <Heading
          title={t('Check your email')}
          subtitle={t('Enter the 6-digit code sent to {0}. It expires in 10 minutes.', email)}
        />
        <Banner message={error} />
        <Banner tone='success' message={notice} />
        <OtpInput value={code} onChange={handleCode} disabled={busy} />
        <Button
          title={t('Verify code')}
          loading={busy}
          disabled={code.length !== 6}
          onPress={() => verifyCode(code)}
        />
        <TextLink title={resend.label} disabled={resend.disabled} onPress={resendCode} />
      </Screen>
    );
  }

  return (
    <Screen underHeader>
      <Heading title={t('Choose a new password')} subtitle={t('Use at least {0} characters.', MIN_PASSWORD_LENGTH)} />
      <Banner message={error} />
      <PasswordField
        label={t('New password')}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder={t('At least {0} characters', MIN_PASSWORD_LENGTH)}
        autoComplete='new-password'
        textContentType='newPassword'
        returnKeyType='next'
        onSubmitEditing={() => confirmInput.current?.focus()}
        submitBehavior='submit'
      />
      <PasswordField
        ref={confirmInput}
        label={t('Confirm password')}
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        placeholder={t('Repeat your new password')}
        autoComplete='new-password'
        textContentType='newPassword'
        returnKeyType='go'
        onSubmitEditing={updatePassword}
      />
      <Button title={t('Update password')} loading={busy} onPress={updatePassword} />
    </Screen>
  );
}
