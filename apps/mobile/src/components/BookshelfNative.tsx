import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { computeSpineMetrics, themes } from '@mariposa/design-tokens';
import type { ThemeMode } from '@mariposa/design-tokens';
import type { UserBook } from '@mariposa/shared';

interface BookshelfNativeProps {
  books: UserBook[];
  themeMode: ThemeMode;
  onSelectBook: (item: UserBook) => void;
}

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export const BookshelfNative: React.FC<BookshelfNativeProps> = ({
  books,
  themeMode,
  onSelectBook,
}) => {
  const palette = themes[themeMode];
  const shelves = chunk(books, 7);

  return (
    <View style={styles.container}>
      {shelves.map((row, idx) => (
        <View key={idx} style={styles.shelfUnit}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
          >
            {row.map((item) => {
              const metrics = computeSpineMetrics(item.book.pages, item.book.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.82}
                  onPress={() => onSelectBook(item)}
                  style={[
                    styles.spine,
                    {
                      width: metrics.width,
                      height: metrics.height,
                      backgroundColor: item.book.spineColor,
                    },
                  ]}
                >
                  <View
                    style={[styles.band, { backgroundColor: item.book.spineAccent }]}
                  />
                  {item.isFavorite && <View style={styles.ribbon} />}
                  <View style={styles.titleWrap}>
                    <Text
                      numberOfLines={1}
                      style={[styles.titleText, { color: item.book.spineTextColor }]}
                    >
                      {item.book.title}
                    </Text>
                  </View>
                  <View
                    style={[styles.band, { backgroundColor: item.book.spineAccent, opacity: 0.55 }]}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={[styles.plankTop, { backgroundColor: palette.bgShelfTop }]} />
          <View style={[styles.plankEdge, { backgroundColor: palette.bgShelfEdge }]} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 22, marginTop: 10 },
  shelfUnit: {},
  row: { alignItems: 'flex-end', gap: 4, paddingHorizontal: 8, minHeight: 196 },
  spine: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    overflow: 'hidden',
  },
  band: { width: '100%', height: 2, opacity: 0.72 },
  ribbon: {
    position: 'absolute',
    top: 0,
    right: 5,
    width: 6,
    height: 14,
    backgroundColor: '#F2A93B',
  },
  titleWrap: {
    width: 112,
    transform: [{ rotate: '-90deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: { fontSize: 10.5, fontWeight: '700' },
  plankTop: { height: 7, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  plankEdge: { height: 13, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
});
