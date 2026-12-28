import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { BuddyRead, UserBook, UserProfile } from '@mariposa/shared';

interface HomeScreenProps {
  themeMode: ThemeMode;
  user: UserProfile;
  books: UserBook[];
  buddyRead?: BuddyRead;
  onQuickProgress: (userBookId: string, delta: number) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  themeMode,
  user,
  books,
  buddyRead,
  onQuickProgress,
}) => {
  const palette = themes[themeMode];
  const reading = books.filter((b) => b.status === 'reading');

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={[styles.hero, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.kicker, { color: palette.accentAmber }]}>BOA NOITE, {user.name.toUpperCase()}</Text>
        <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>Só mais um capítulo sob a luz?</Text>
        <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
          Sequência de {user.streakDays} dias · Conectado à API Mariposa.
        </Text>
      </View>

      <Text style={[styles.section, { color: palette.textPrimary }]}>Lendo agora</Text>
      {reading.map((item) => {
        const pct = Math.min(100, Math.round((item.currentPage / item.book.pages) * 100));
        return (
          <View
            key={item.id}
            style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}
          >
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bookTitle, { color: palette.textPrimary }]}>{item.book.title}</Text>
                <Text style={[styles.bookAuthor, { color: palette.textSecondary }]}>{item.book.author}</Text>
              </View>
              <Text style={[styles.badge, { color: palette.accentAmber, backgroundColor: palette.accentAmberSoft }]}>
                {pct}%
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.bgElevated }]}>
              <View style={[styles.fill, { width: `${pct}%`, backgroundColor: palette.accentAmber }]} />
            </View>
            <View style={styles.footerRow}>
              <Text style={[styles.pages, { color: palette.textMuted }]}>
                pág. {item.currentPage}/{item.book.pages}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.btnSec, { backgroundColor: palette.bgElevated }]}
                  onPress={() => onQuickProgress(item.id, 15)}
                >
                  <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 12 }}>+15</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnPri, { backgroundColor: palette.accentAmber }]}
                  onPress={() => onQuickProgress(item.id, 30)}
                >
                  <Text style={{ color: '#17120C', fontWeight: '700', fontSize: 12 }}>+30</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}

      {buddyRead && (
        <>
          <Text style={[styles.section, { color: palette.textPrimary }]}>Leitura a Dois</Text>
          <View style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
            <Text style={[styles.bookTitle, { color: palette.textPrimary }]}>{buddyRead.book.title}</Text>
            {buddyRead.members.map((m) => {
              const pct = Math.min(100, Math.round((m.currentPage / buddyRead.book.pages) * 100));
              return (
                <View key={m.id} style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: palette.textSecondary, fontSize: 12 }}>{m.name}</Text>
                    <Text style={{ color: m.color, fontSize: 12, fontWeight: '700' }}>
                      pág. {m.currentPage} ({pct}%)
                    </Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: palette.bgElevated }]}>
                    <View style={[styles.fill, { width: `${pct}%`, backgroundColor: m.color }]} />
                  </View>
                </View>
              );
            })}
            <Text style={{ color: palette.accentIris, fontSize: 12, marginTop: 12, fontWeight: '600' }}>
              {buddyRead.recentReaction}
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  hero: { padding: 18, borderRadius: 22, borderWidth: 1 },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  heroTitle: { fontSize: 24, fontWeight: '700', marginTop: 6 },
  heroSub: { fontSize: 13, marginTop: 6 },
  section: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  card: { padding: 14, borderRadius: 18, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bookTitle: { fontSize: 16, fontWeight: '700' },
  bookAuthor: { fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  track: { height: 7, borderRadius: 999, overflow: 'hidden', marginTop: 12 },
  fill: { height: '100%', borderRadius: 999 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  pages: { fontSize: 12 },
  btnSec: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  btnPri: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
