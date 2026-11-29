import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { api, errorMessage } from '@/lib/api';
import { radius, space } from '@/lib/theme';
import { useAuth } from './auth-context';
import { t, useLanguage } from '@/lib/i18n';

function AppleLogo({ color, size = 18 }: { color: string; size?: number }) {
  useLanguage();
  return (
    <Svg width={size} height={size} viewBox='0 0 24 24'>
      <Path
        fill={color}
        d='M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z'
      />
    </Svg>
  );
}

export function AppleButton({ onError }: { onError: (message: string) => void }) {
  useLanguage();
  const dark = useColorScheme() === 'dark';
  const { signInWithApple, signInWithAppleCode } = useAuth();
  const [available, setAvailable] = useState(Platform.OS === 'android');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    if (Platform.OS === 'ios') {
      void AppleAuthentication.isAvailableAsync().then(value => { if (active) setAvailable(value); }).catch(() => undefined);
    }
    return () => { active = false; };
  }, []);
  if (!available) return null;

  const signInIos = async () => {
    const { nonce } = await api<{ nonce: string }>('auth/apple/challenge', { method: 'POST' });
    const credential = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL], nonce });
    if (!credential.identityToken || !credential.authorizationCode) throw new Error('Apple did not return sign-in credentials.');
    await signInWithApple(credential.identityToken, credential.authorizationCode, nonce);
  };

  const signInAndroid = async () => {
    const redirectUri = Linking.createURL('auth/apple');
    const { authUrl } = await api<{ authUrl: string }>('auth/apple/challenge', {
      body: { platform: 'android', redirectUri },
    });
    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
    if (result.type !== 'success') return;
    const parsed = new URL(result.url);
    const authError = parsed.searchParams.get('error');
    if (authError) {
      if (authError === 'canceled') return;
      throw new Error(authError);
    }
    const code = parsed.searchParams.get('code');
    if (!code) throw new Error('Apple did not return sign-in credentials.');
    await signInWithAppleCode(code);
  };

  const signIn = async () => {
    if (pending.current) return;
    pending.current = true; setBusy(true); onError('');
    try {
      if (Platform.OS === 'ios') await signInIos();
      else await signInAndroid();
    } catch (error: unknown) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ERR_REQUEST_CANCELED')) onError(errorMessage(error));
    } finally { pending.current = false; setBusy(false); }
  };

  if (Platform.OS === 'ios') {
    return (
      <View pointerEvents={busy ? 'none' : 'auto'} accessibilityState={{ busy }} style={{ opacity: busy ? 0.6 : 1 }}>
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={{ width: '100%', height: 52 }}
          onPress={signIn}
        />
      </View>
    );
  }

  const backgroundColor = dark ? '#FFFFFF' : '#000000';
  const pressedBackgroundColor = dark ? '#E5E7EB' : '#1F2937';
  const textColor = dark ? '#000000' : '#FFFFFF';

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={t('Continue with Apple')}
      disabled={busy}
      onPress={signIn}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? pressedBackgroundColor : backgroundColor, opacity: busy ? 0.6 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          <AppleLogo color={textColor} size={18} />
          <Text style={[styles.text, { color: textColor }]}>{t('Continue with Apple')}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
