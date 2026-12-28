import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { OAuthProvidersConfig, UserProfile } from '@mariposa/shared';
import {
  getApiBaseUrl,
  getOAuthProviders,
  loginWithApple,
  loginWithGoogle,
  setApiBaseUrl,
} from '../lib/api';

WebBrowser.maybeCompleteAuthSession();

interface SettingsScreenProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  users: UserProfile[];
  activeUserId: string;
  onSwitchUser: (id: string) => void;
  onReload: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  themeMode,
  onToggleTheme,
  users,
  activeUserId,
  onSwitchUser,
  onReload,
}) => {
  const palette = themes[themeMode];
  const [urlDraft, setUrlDraft] = useState(getApiBaseUrl());
  const [providers, setProviders] = useState<OAuthProvidersConfig>({
    google: { enabled: false },
    apple: { enabled: false },
  });

  useEffect(() => {
    getOAuthProviders()
      .then(setProviders)
      .catch(() => {});
  }, []);

  const handleGooglePress = async () => {
    if (!providers.google.enabled || !providers.google.clientId) {
      Alert.alert(
        'Google não configurado',
        'Defina GOOGLE_CLIENT_ID em apps/api/.env e reinicie a API.',
      );
      return;
    }

    try {
      const redirectUri = AuthSession.makeRedirectUri({ scheme: 'mariposa' });
      const request = new AuthSession.AuthRequest({
        clientId: providers.google.clientId,
        redirectUri,
        scopes: ['openid', 'profile', 'email'],
        responseType: AuthSession.ResponseType.IdToken,
      });
      const result = await request.promptAsync({
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      });
      if (result.type === 'success' && result.params?.id_token) {
        const auth = await loginWithGoogle(result.params.id_token);
        Alert.alert('Conectado!', `Entrou via Google como ${auth.user.name}.`);
        onSwitchUser(auth.user.id);
      }
    } catch (err) {
      Alert.alert('Erro', err instanceof Error ? err.message : 'Falha ao entrar com Google.');
    }
  };

  const handleApplePress = async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) {
        Alert.alert('Erro', 'A Apple não retornou o token de identidade.');
        return;
      }
      const name = [credential.fullName?.givenName, credential.fullName?.familyName]
        .filter(Boolean)
        .join(' ')
        .trim();
      const auth = await loginWithApple({
        idToken: credential.identityToken,
        name: name || undefined,
        email: credential.email || undefined,
      });
      Alert.alert('Conectado!', `Entrou via Apple como ${auth.user.name}.`);
      onSwitchUser(auth.user.id);
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return;
      Alert.alert('Erro', err instanceof Error ? err.message : 'Falha ao entrar com Apple.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={[styles.title, { color: palette.textPrimary }]}>Ajustes</Text>

      <View style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.label, { color: palette.textPrimary }]}>Entrar com conta</Text>

        <TouchableOpacity
          style={[styles.googleBtn, { borderColor: palette.borderStrong }]}
          onPress={handleGooglePress}
        >
          <Text style={styles.googleBtnText}>Continuar com Google</Text>
        </TouchableOpacity>

        {Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={
              themeMode === 'dark'
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={12}
            style={{ width: '100%', height: 44 }}
            onPress={handleApplePress}
          />
        )}
      </View>

      <View style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.label, { color: palette.textPrimary }]}>Tema visual</Text>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: palette.accentAmber }]}
          onPress={onToggleTheme}
        >
          <Text style={{ color: '#17120C', fontWeight: '700' }}>
            {themeMode === 'dark' ? 'Mudar para Tema Papel' : 'Mudar para Tema Meia-Noite'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.label, { color: palette.textPrimary }]}>Perfil ativo</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {users.map((u) => {
            const active = u.id === activeUserId;
            return (
              <TouchableOpacity
                key={u.id}
                onPress={() => onSwitchUser(u.id)}
                style={[
                  styles.chip,
                  { backgroundColor: active ? palette.accentAmber : palette.bgElevated },
                ]}
              >
                <Text style={{ color: active ? '#17120C' : palette.textPrimary, fontWeight: '700' }}>
                  {u.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.label, { color: palette.textPrimary }]}>Servidor Mariposa API</Text>
        <TextInput
          value={urlDraft}
          onChangeText={setUrlDraft}
          placeholder="http://192.168.1.219:3333"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { backgroundColor: palette.bgElevated, color: palette.textPrimary, borderColor: palette.borderSubtle },
          ]}
        />
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: palette.accentIris }]}
          onPress={() => {
            setApiBaseUrl(urlDraft);
            onReload();
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Salvar e reconectar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  card: { padding: 14, borderRadius: 18, borderWidth: 1, gap: 10 },
  label: { fontSize: 14, fontWeight: '700' },
  btn: { paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  googleBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
  },
  googleBtnText: { color: '#1E1A26', fontWeight: '700', fontSize: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  input: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, fontSize: 13 },
});
