import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { BookSearchResult } from '@mariposa/shared';
import { searchBooks } from '../lib/api';
import { IsbnCameraScanner } from '../components/IsbnCameraScanner';

interface SearchScreenProps {
  themeMode: ThemeMode;
  onAddBook: (book: BookSearchResult) => Promise<void>;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({ themeMode, onAddBook }) => {
  const palette = themes[themeMode];
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setQuery(clean);
    setLoading(true);
    try {
      const items = await searchBooks(clean);
      setResults(items);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Buscar livros</Text>
        <Text style={[styles.sub, { color: palette.textSecondary }]}>
          BrasilAPI ISBN · Google Books · Open Library
        </Text>

        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => runSearch(query)}
            placeholder="Título, autor ou ISBN"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { backgroundColor: palette.bgElevated, color: palette.textPrimary, borderColor: palette.borderSubtle },
            ]}
          />
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: palette.accentAmber }]}
            onPress={() => runSearch(query)}
          >
            <Text style={{ color: '#17120C', fontWeight: '700' }}>Buscar</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.scanBtn, { backgroundColor: palette.bgSurface, borderColor: palette.accentAmber }]}
          onPress={() => setScannerOpen(true)}
        >
          <Text style={{ color: palette.accentAmber, fontWeight: '700' }}>
            Escanear código de barras (ISBN) com a câmera
          </Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator color={palette.accentAmber} style={{ marginTop: 24 }} />}

        {results.map((b) => (
          <View
            key={b.id}
            style={[styles.card, { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.bookTitle, { color: palette.textPrimary }]}>{b.title}</Text>
              <Text style={[styles.bookAuthor, { color: palette.textSecondary }]}>
                {b.author} · {b.pages} pág.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: palette.accentAmber }]}
              onPress={() => onAddBook(b)}
            >
              <Text style={{ color: '#17120C', fontWeight: '700', fontSize: 12 }}>+ Add</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <Modal visible={scannerOpen} animationType="slide">
        <IsbnCameraScanner
          onClose={() => setScannerOpen(false)}
          onDetected={(isbn) => {
            setScannerOpen(false);
            runSearch(isbn);
          }}
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  sub: { fontSize: 12.5, marginBottom: 6 },
  searchRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14, borderWidth: 1, fontSize: 14 },
  btn: { paddingHorizontal: 16, borderRadius: 14, justifyContent: 'center' },
  scanBtn: { paddingVertical: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center', marginTop: 4 },
  card: { padding: 13, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bookTitle: { fontSize: 14.5, fontWeight: '700' },
  bookAuthor: { fontSize: 12, marginTop: 2 },
  addBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
});
