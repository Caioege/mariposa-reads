import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { CustomShelf, UserBook, UserProfile } from '@mariposa/shared';
import { BookshelfNative } from '../components/BookshelfNative';

interface ShelfScreenProps {
  themeMode: ThemeMode;
  user: UserProfile;
  books: UserBook[];
  shelves: CustomShelf[];
  onSelectBook: (item: UserBook) => void;
}

const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'favorites', label: 'Favoritos' },
  { id: 'reading', label: 'Lendo' },
  { id: 'want_to_read', label: 'Fila' },
] as const;

export const ShelfScreen: React.FC<ShelfScreenProps> = ({
  themeMode,
  user,
  books,
  shelves,
  onSelectBook,
}) => {
  const palette = themes[themeMode];
  const [filter, setFilter] = useState<string>('all');

  const customShelf = shelves.find((s) => `custom:${s.id}` === filter);
  const visible = customShelf
    ? customShelf.bookIds
        .map((id) => books.find((b) => b.id === id))
        .filter((b): b is UserBook => Boolean(b))
    : books.filter((b) => {
        if (filter === 'favorites') return b.isFavorite;
        if (filter === 'reading') return b.status === 'reading';
        if (filter === 'want_to_read') return b.status === 'want_to_read';
        return true;
      });

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={[styles.profileCard, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.name, { color: palette.textPrimary }]}>{user.name}</Text>
        <Text style={[styles.handle, { color: palette.accentAmber }]}>{user.handle}</Text>
        <Text style={[styles.bio, { color: palette.textSecondary }]}>{user.bio}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => setFilter(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.accentAmber : palette.bgSurface,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <Text style={{ color: active ? '#17120C' : palette.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        {shelves.map((shelf) => {
          const id = `custom:${shelf.id}`;
          const active = filter === id;
          return (
            <TouchableOpacity
              key={shelf.id}
              onPress={() => setFilter(id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.accentAmber : palette.bgSurface,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <Text style={{ color: active ? '#17120C' : palette.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {shelf.name} ({shelf.bookIds.length})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <BookshelfNative books={visible} themeMode={themeMode} onSelectBook={onSelectBook} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 36 },
  profileCard: { padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 14 },
  name: { fontSize: 22, fontWeight: '700' },
  handle: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  bio: { fontSize: 12.5, marginTop: 8, lineHeight: 18 },
  chips: { gap: 8, paddingBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
