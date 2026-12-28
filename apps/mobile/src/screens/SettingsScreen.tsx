import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { UserProfile } from '@mariposa/shared';
import { getApiBaseUrl, setApiBaseUrl } from '../lib/api';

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

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={[styles.title, { color: palette.textPrimary }]}>Ajustes</Text>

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
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  input: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, fontSize: 13 },
});
