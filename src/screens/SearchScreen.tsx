import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { EntityRow } from '../components/EntityRow';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getChapters, RESULTS, searchCatalog } from '../services/catalog';
import { AppPalette } from '../theme/colors';
import { EntitySummary } from '../types/icd11';

interface SearchScreenProps {
  palette: AppPalette;
  bookmarkCodes: string[];
  onOpenEntity: (id: number) => void;
  onToggleBookmark: (code: string) => void;
}

const QUICK_SUGGESTIONS = [
  '5A11',
  'Depresión',
  'Hipertensión',
  'Asma',
  'Migraña',
  'TEA',
  'COVID-19',
  'Dolor crónico',
];

export const SearchScreen: React.FC<SearchScreenProps> = ({
  palette,
  bookmarkCodes,
  onOpenEntity,
  onToggleBookmark,
}) => {
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState<string | null>(null);
  const [chapters, setChapters] = useState<EntitySummary[]>([]);
  const [results, setResults] = useState<EntitySummary[]>([]);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [error, setError] = useState(false);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    getChapters(db).then(setChapters);
  }, [db]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const next = await searchCatalog(db, query, chapterFilter);
        if (!active) return;
        setResults(next);
        setError(false);
      } catch {
        if (!active) return;
        setResults([]);
        setError(true);
      }
      setSearchedQuery(query);
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [db, query, chapterFilter]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {/* Buscador principal */}
      <View style={[styles.searchBoxWrap, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <View
          style={[
            styles.searchInputRow,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search-outline" size={20} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar código (ej. 5A11, BA00) o diagnóstico..."
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.textPrimary }]}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <Ionicons name="close-circle" size={20} color={palette.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Sugerencias rápidas cuando el buscador está vacío */}
        {query.trim().length === 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {QUICK_SUGGESTIONS.map((term) => (
              <Pressable
                key={term}
                onPress={() => setQuery(term)}
                style={[
                  styles.quickChip,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.quickChipText, { color: palette.textSecondary }]}>
                  {term}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Filtro rápido por capítulo */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chapterFilterRow}
        >
          <Pressable
            onPress={() => setChapterFilter(null)}
            style={[
              styles.filterPill,
              {
                backgroundColor: chapterFilter === null ? palette.primary : palette.surface,
                borderColor: chapterFilter === null ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={{
                color: chapterFilter === null ? palette.primaryOn : palette.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Todos
            </Text>
          </Pressable>

          {chapters.map((ch) => {
            const selected = chapterFilter === ch.chapter;
            return (
              <Pressable
                key={ch.chapter}
                onPress={() => setChapterFilter(selected ? null : ch.chapter)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: selected ? palette.primary : palette.surface,
                    borderColor: selected ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: selected ? palette.primaryOn : palette.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {ch.chapter} · {CHAPTER_STYLES[ch.chapter]?.shortTitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={hasQuery ? results : []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          hasQuery && results.length > 0 ? (
            <Text style={[styles.resultCountText, { color: palette.textMuted }]}>
              {results.length === RESULTS
                ? `Primeros ${RESULTS} resultados`
                : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          hasQuery && searchedQuery !== query ? undefined : (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                {!hasQuery
                  ? 'Busque por diagnóstico, código o sigla'
                  : error
                    ? 'No se pudo completar la búsqueda'
                    : `Sin coincidencias para «${query}»`}
              </Text>
              <Text style={[styles.emptyDesc, { color: palette.textMuted }]}>
                {!hasQuery
                  ? 'La CIE-11 completa está en el teléfono: no necesita conexión.'
                  : chapterFilter
                    ? 'Pruebe con otro término o quite el filtro de capítulo.'
                    : 'Pruebe con otro término o recorra los capítulos.'}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const { code } = item;
          const saved = code !== null && bookmarkCodes.includes(code);
          return (
            <EntityRow
              entity={item}
              palette={palette}
              subtitle={`Cap. ${item.chapter} · ${CHAPTER_STYLES[item.chapter]?.shortTitle ?? ''}`}
              onPress={() => onOpenEntity(item.id)}
              trailing={
                code && item.kind === 'category' ? (
                  <Pressable
                    onPress={() => onToggleBookmark(code)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={saved ? `Quitar ${code} de guardados` : `Guardar ${code}`}
                  >
                    <Ionicons
                      name={saved ? 'bookmark' : 'bookmark-outline'}
                      size={20}
                      color={saved ? palette.primary : palette.textMuted}
                    />
                  </Pressable>
                ) : undefined
              }
            />
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBoxWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chapterFilterRow: {
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 10,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
