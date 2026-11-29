import { AppleButton } from '@/features/auth/apple-button';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { Banner, Button, Divider, Field, Heading, PasswordField, Screen, type TextInputRef, TextLink } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { GoogleButton } from '@/features/auth/google-button';
import { emailError } from '@/features/auth/validation';
import { errorMessage } from '@/lib/api';
import { t, useLanguage } from '@/lib/i18n';

export default function SignInScreen() {
  useLanguage();
  const { signIn } = useAuth();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const passwordInput = useRef<TextInputRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const invalid = emailError(email);
    setFieldError(invalid);
    setError('');
    if (invalid) return;
    if (!password) {
      setError(t('Enter your password'));
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  };

  return (
    <Screen underHeader>
      <Heading title={t('Welcome back')} subtitle={t('Sign in to your Genit account.')} />
      {!error ? <Banner tone='success' message={notice} /> : null}
      <Banner message={error} />
      <AppleButton onError={setError} />
      <GoogleButton onError={setError} />
      <Divider label='or' />
      <Field
        label={t('Email')}
        value={email}
        onChangeText={setEmail}
        error={fieldError}
        placeholder={t('you@company.com')}
        keyboardType='email-address'
        autoCapitalize='none'
        autoCorrect={false}
        autoComplete='email'
        textContentType='username'
        returnKeyType='next'
        onSubmitEditing={() => passwordInput.current?.focus()}
        submitBehavior='submit'
      />
      <PasswordField
        ref={passwordInput}
        label={t('Password')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('Your password')}
        autoComplete='current-password'
        textContentType='password'
        returnKeyType='go'
        onSubmitEditing={submit}
      />
      <View style={{ alignSelf: 'flex-end' }}>
        <TextLink
          title={t('Forgot password?')}
          onPress={() =>
            router.push({ pathname: '/forgot-password', params: { email: email.trim() } })
          }
        />
      </View>
      <Button title={t('Sign in')} loading={busy} onPress={submit} />
      <TextLink
        prefix={t('New to Genit?')}
        title={t('Create an account')}
        onPress={() => router.replace('/sign-up')}
      />
    </Screen>
  );
}
