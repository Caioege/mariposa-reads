import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import { INITIAL_BUDDY_READ, INITIAL_USER_BOOKS, USER_PROFILE } from '@mariposa/shared';
import type { BookSearchResult, BuddyRead, CustomShelf, UserBook, UserProfile } from '@mariposa/shared';
import { addBook, getLibrary, listUsers, updateBook } from './src/lib/api';
import { HomeScreen } from './src/screens/HomeScreen';
import { ShelfScreen } from './src/screens/ShelfScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type MobileTab = 'home' | 'shelf' | 'search' | 'settings';

const FALLBACK_USER: UserProfile = {
  id: 'u-caio',
  name: USER_PROFILE.name,
  handle: USER_PROFILE.handle,
  bio: USER_PROFILE.bio,
  initials: 'C',
  accentColor: '#F2A93B',
  yearlyGoal: USER_PROFILE.yearlyGoal,
  shelfTheme: 'walnut',
  streakDays: USER_PROFILE.streakDays,
};

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [tab, setTab] = useState<MobileTab>('home');
  const [users, setUsers] = useState<UserProfile[]>([FALLBACK_USER]);
  const [user, setUser] = useState<UserProfile>(FALLBACK_USER);
  const [books, setBooks] = useState<UserBook[]>(INITIAL_USER_BOOKS);
  const [shelves, setShelves] = useState<CustomShelf[]>([]);
  const [buddyRead, setBuddyRead] = useState<BuddyRead | undefined>(INITIAL_BUDDY_READ);

  const palette = themes[themeMode];

  const loadData = useCallback(async (userId?: string) => {
    try {
      const [uList, lib] = await Promise.all([listUsers(), getLibrary(userId)]);
      if (uList.length > 0) setUsers(uList);
      setUser(lib.user);
      setBooks(lib.books);
      setShelves(lib.shelves ?? []);
      setBuddyRead(lib.buddyReads[0]);
    } catch {
      // Mantém dados locais quando fora da rede doméstica
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickProgress = async (userBookId: string, delta: number) => {
    const item = books.find((b) => b.id === userBookId);
    if (!item) return;
    const nextPage = Math.min(item.book.pages, item.currentPage + delta);
    try {
      await updateBook(userBookId, {
        currentPage: nextPage,
        status: nextPage >= item.book.pages ? 'read' : 'reading',
      });
      await loadData(user.id);
    } catch {
      setBooks((prev) =>
        prev.map((b) => (b.id === userBookId ? { ...b, currentPage: nextPage } : b)),
      );
    }
  };

  const handleAddBook = async (result: BookSearchResult) => {
    try {
      await addBook({
        userId: user.id,
        title: result.title,
        author: result.author,
        isbn13: result.isbn13,
        pages: result.pages,
        publisher: result.publisher,
        coverUrl: result.coverUrl,
        spineColor: result.spineColor,
        status: 'want_to_read',
      });
      await loadData(user.id);
      Alert.alert('Adicionado!', `“${result.title}” entrou na sua estante.`);
      setTab('shelf');
    } catch {
      Alert.alert('Offline', 'Verifique o IP da API na aba Ajustes.');
    }
  };

  const tabs: { id: MobileTab; label: string }[] = [
    { id: 'home', label: 'Início' },
    { id: 'shelf', label: 'Estante' },
    { id: 'search', label: 'Buscar' },
    { id: 'settings', label: 'Ajustes' },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.bgCanvas }]} edges={['top', 'bottom']}>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <View style={{ flex: 1 }}>
          {tab === 'home' && (
            <HomeScreen
              themeMode={themeMode}
              user={user}
              books={books}
              buddyRead={buddyRead}
              onQuickProgress={handleQuickProgress}
            />
          )}
          {tab === 'shelf' && (
            <ShelfScreen
              themeMode={themeMode}
              user={user}
              books={books}
              shelves={shelves}
              onSelectBook={(item) =>
                Alert.alert(item.book.title, `${item.book.author} · ${item.book.pages} páginas`)
              }
            />
          )}
          {tab === 'search' && (
            <SearchScreen themeMode={themeMode} onAddBook={handleAddBook} />
          )}
          {tab === 'settings' && (
            <SettingsScreen
              themeMode={themeMode}
              onToggleTheme={() => setThemeMode((t) => (t === 'dark' ? 'light' : 'dark'))}
              users={users}
              activeUserId={user.id}
              onSwitchUser={(id) => loadData(id)}
              onReload={() => loadData(user.id)}
            />
          )}
        </View>

        <View
          style={[
            styles.tabBar,
            { backgroundColor: palette.bgSurface, borderTopColor: palette.borderSubtle },
          ]}
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <TouchableOpacity key={t.id} style={styles.tabBtn} onPress={() => setTab(t.id)}>
                <Text
                  style={{
                    color: active ? palette.accentAmber : palette.textMuted,
                    fontSize: 12,
                    fontWeight: active ? '700' : '500',
                  }}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  tabBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
});
