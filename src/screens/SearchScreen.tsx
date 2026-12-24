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
import {
  ChapterFamilyArtwork,
  EmptyStateArtwork,
} from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import { EntityRow } from '../components/EntityRow';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getChapters, RESULTS, searchCatalog } from '../services/catalog';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getChapterFamilyColors,
  getFamilyForChapter,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { EntitySummary } from '../types/icd11';

interface SearchScreenProps {
  palette: AppPalette;
  query: string;
  onChangeQuery: (query: string) => void;
  chapterFilter: string | null;
  onChangeChapterFilter: (chapter: string | null) => void;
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
  query,
  onChangeQuery: setQuery,
  chapterFilter,
  onChangeChapterFilter: setChapterFilter,
  bookmarkCodes,
  onOpenEntity,
  onToggleBookmark,
}) => {
  const db = useSQLiteContext();
  const [chapters, setChapters] = useState<EntitySummary[]>([]);
  const [results, setResults] = useState<EntitySummary[]>([]);
  const [correctedQuery, setCorrectedQuery] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [error, setError] = useState(false);

  const hasQuery = query.trim().length > 0;
  const activeVignetteFamily = chapterFilter
    ? getFamilyForChapter(chapterFilter).id
    : 'cobalto';

  useEffect(() => {
    getChapters(db).then(setChapters);
  }, [db]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const next = await searchCatalog(db, query, chapterFilter);
        if (!active) return;
        setResults(next.items);
        setCorrectedQuery(next.correctedQuery);
        setError(false);
      } catch {
        if (!active) return;
        setResults([]);
        setCorrectedQuery(null);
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
      <View style={styles.innerColumn}>
        {/* Banner artístico de 88 dp antes de escribir — se recoge al buscar */}
        {!hasQuery && (
          <View style={[styles.vignetteWrap, { borderBottomColor: palette.border }]}>
            <ChapterFamilyArtwork
              familyId={activeVignetteFamily}
              palette={palette}
              variant="header"
              height={88}
            />
          </View>
        )}

        {/* Buscador principal */}
        <View
          style={[
            styles.searchBoxWrap,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <View
            style={[
              styles.searchInputRow,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.borderStrong },
            ]}
          >
            <Ionicons name="search-outline" size={20} color={palette.textMuted} />
            <TextInput
              nativeID="search-cie11"
              value={query}
              onChangeText={setQuery}
              placeholder="Código, diagnóstico o sigla"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
              accessibilityLabel="Buscar código, diagnóstico o sigla en CIE-11"
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery('')}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
              >
                <Ionicons name="close-circle" size={22} color={palette.textMuted} />
              </Pressable>
            )}
          </View>

          {/* Sugerencias rápidas cuando el buscador está vacío */}
          {!hasQuery && (
            <View style={styles.chipsRow}>
              {QUICK_SUGGESTIONS.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => setQuery(term)}
                  style={({ pressed }) => [
                    styles.quickChip,
                    {
                      backgroundColor: pressed ? palette.primarySoft : palette.surfaceMuted,
                      borderColor: palette.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Buscar ${term}`}
                >
                  <Text
                    style={[styles.quickChipText, { color: palette.textPrimary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                  >
                    {term}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Filtro por capítulo con forma geométrica + número */}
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
                  backgroundColor: chapterFilter === null ? palette.textPrimary : palette.surface,
                  borderColor: chapterFilter === null ? palette.textPrimary : palette.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: chapterFilter === null }}
            >
              <Text
                style={[
                  styles.filterPillText,
                  { color: chapterFilter === null ? palette.background : palette.textPrimary },
                ]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
              >
                Todos (28)
              </Text>
            </Pressable>

            {chapters.map((ch) => {
              const selected = chapterFilter === ch.chapter;
              const { family, colors } = getChapterFamilyColors(ch.chapter, palette.mode);
              const shortTitle = CHAPTER_STYLES[ch.chapter]?.shortTitle ?? ch.title;
              return (
                <Pressable
                  key={ch.chapter}
                  onPress={() => setChapterFilter(selected ? null : ch.chapter)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: selected ? colors.accent : palette.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filtrar capítulo ${ch.chapter}, ${shortTitle}`}
                >
                  <FamilyShapeMark
                    shape={family.shape}
                    color={selected ? colors.onAccent : colors.accent}
                    size={12}
                  />
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: selected ? colors.onAccent : colors.accent },
                    ]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                  >
                    {ch.chapter} · {shortTitle}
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
              <View>
                {correctedQuery ? (
                  <Text
                    style={[styles.correctionText, { color: palette.textPrimary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    Sin coincidencias para «{searchedQuery.trim()}». Resultados de «{correctedQuery}»:
                  </Text>
                ) : null}
                <Text
                  style={[styles.resultCountText, { color: palette.textMuted }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                >
                  {results.length === RESULTS
                    ? `Primeros ${RESULTS} resultados · CIE-11 2026-01 completa`
                    : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} · CIE-11 2026-01 completa`}
                </Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            hasQuery && searchedQuery !== query ? undefined : (
              <View style={styles.emptyWrap}>
                <EmptyStateArtwork palette={palette} variant="search" />
                <Text
                  style={[styles.emptyTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {!hasQuery
                    ? 'Busque por diagnóstico, código o sigla'
                    : error
                      ? 'No se pudo completar la búsqueda'
                      : `Sin coincidencias para «${query}»`}
                </Text>
                <Text
                  style={[styles.emptyDesc, { color: palette.textSecondary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {!hasQuery
                    ? 'La CIE-11 2026-01 completa en español está guardada en el dispositivo: no necesita conexión.'
                    : chapterFilter
                      ? 'Pruebe con otro término clínico o quite el filtro de capítulo activo.'
                      : 'Pruebe con otro término clínico, sinónimo o recorra los capítulos.'}
                </Text>
                {hasQuery && (
                  <Pressable
                    onPress={() => {
                      setQuery('');
                      setChapterFilter(null);
                    }}
                    style={[
                      styles.resetBtn,
                      { backgroundColor: palette.surface, borderColor: palette.borderStrong },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar búsqueda y filtros"
                  >
                    <Text
                      style={[styles.resetBtnText, { color: palette.primary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Limpiar búsqueda y filtros
                    </Text>
                  </Pressable>
                )}
              </View>
            )
          }
          renderItem={({ item }) => {
            const { code } = item;
            const saved = code !== null && bookmarkCodes.includes(code);
            const { family, colors } = getChapterFamilyColors(item.chapter, palette.mode);
            const shortTitle = CHAPTER_STYLES[item.chapter]?.shortTitle ?? '';

            return (
              <EntityRow
                entity={item}
                palette={palette}
                highlightQuery={correctedQuery ?? query}
                subtitle={`Cap. ${item.chapter} · ${shortTitle}`}
                onPress={() => onOpenEntity(item.id)}
                trailing={
                  code && item.kind === 'category' ? (
                    <Pressable
                      onPress={() => onToggleBookmark(code)}
                      style={styles.bookmarkBtn}
                      accessibilityRole="button"
                      accessibilityLabel={saved ? `Quitar ${code} de guardados` : `Guardar ${code}`}
                    >
                      <Ionicons
                        name={saved ? 'bookmark' : 'bookmark-outline'}
                        size={22}
                        color={saved ? colors.accent : palette.textMuted}
                      />
                    </Pressable>
                  ) : undefined
                }
              />
            );
          }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  innerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
  },
  vignetteWrap: {
    borderBottomWidth: 1,
  },
  searchBoxWrap: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.lg,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    minHeight: 52,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    paddingVertical: SPACING.sm,
  },
  clearBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.pill,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  quickChip: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  quickChipText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  chapterFilterRow: {
    gap: SPACING.sm,
    paddingRight: SPACING.sm,
  },
  filterPill: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  filterPillText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  correctionText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
    paddingBottom: SPACING.sm,
  },
  resultCountText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
    paddingBottom: SPACING.xs,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.sm,
  },
  bookmarkBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  emptyTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 17,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  resetBtn: {
    minHeight: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  resetBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
});
