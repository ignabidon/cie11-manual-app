import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ChapterFamilyArtwork,
  EmptyStateArtwork,
} from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import {
  getAllChapters,
  getChapterByNumber,
  searchHybridCatalog,
} from '../services/hybridRepository';
import { isWhoApiConfigured } from '../services/whoIcd11Api';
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
import { ICD11Entity, SearchMatchInfo, WHOApiCredentials } from '../types/icd11';

interface SearchScreenProps {
  palette: AppPalette;
  apiConfig: WHOApiCredentials;
  bookmarkCodes: string[];
  onSelectEntity: (entity: ICD11Entity) => void;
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

const MATCH_FIELD_LABELS: Record<SearchMatchInfo['matchedField'], string> = {
  code: 'Código exacto',
  title: 'Título oficial',
  synonym: 'Sinónimo clínico',
  inclusion: 'Inclusión',
  definition: 'Definición',
};

function renderHighlightedTitle(
  title: string,
  query: string,
  highlightBg: string
): React.ReactNode {
  const cleanQuery = query.trim();
  if (!cleanQuery) return title;

  const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const normTitle = strip(title);
  const normQuery = strip(cleanQuery);
  const idx = normTitle.indexOf(normQuery);
  if (idx === -1) return title;

  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + cleanQuery.length);
  const after = title.slice(idx + cleanQuery.length);

  return (
    <>
      {before}
      <Text style={{ backgroundColor: highlightBg, borderRadius: 4 }}>{match}</Text>
      {after}
    </>
  );
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  palette,
  apiConfig,
  bookmarkCodes,
  onSelectEntity,
  onToggleBookmark,
}) => {
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState<string | null>(null);
  const [results, setResults] = useState<SearchMatchInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [usedWhoApi, setUsedWhoApi] = useState(false);
  const [apiWarning, setApiWarning] = useState<string | undefined>(undefined);

  const chapters = getAllChapters();
  const whoReady = isWhoApiConfigured(apiConfig);
  const activeVignetteFamily = chapterFilter ? getFamilyForChapter(chapterFilter).id : 'cobalto';
  const showVignette = query.trim().length === 0;

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      const response = await searchHybridCatalog(query, apiConfig, chapterFilter);
      if (active) {
        setResults(response.results);
        setUsedWhoApi(response.usedWhoApi);
        setApiWarning(response.apiWarning);
        setIsLoading(false);
      }
    }, query.trim() && whoReady ? 260 : 40);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, chapterFilter, apiConfig, whoReady]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.innerColumn}>
        {/* Viñeta artística compacta (58 dp) antes de escribir — se recoge al buscar */}
        {showVignette && (
          <View style={[styles.vignetteWrap, { borderBottomColor: palette.border }]}>
            <ChapterFamilyArtwork
              familyId={activeVignetteFamily}
              palette={palette}
              variant="vignette"
              height={58}
            />
          </View>
        )}

        {/* Cabecera de búsqueda */}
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
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar código (ej. 5A11) o diagnóstico..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Buscar código o diagnóstico en CIE-11"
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
          {showVignette && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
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
            </ScrollView>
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
                  {
                    color: chapterFilter === null ? palette.background : palette.textPrimary,
                  },
                ]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
              >
                Todos (28)
              </Text>
            </Pressable>

            {chapters.map((ch) => {
              const selected = chapterFilter === ch.number;
              const { family, colors } = getChapterFamilyColors(ch.number, palette.mode);
              return (
                <Pressable
                  key={ch.number}
                  onPress={() => setChapterFilter(selected ? null : ch.number)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: selected ? colors.accent : palette.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filtrar capítulo ${ch.number}, ${ch.shortTitle}, familia ${family.name}`}
                >
                  <FamilyShapeMark
                    shape={family.shape}
                    color={selected ? colors.onAccent : colors.accent}
                    size={12}
                  />
                  <Text
                    style={[
                      styles.filterPillText,
                      {
                        color: selected ? colors.onAccent : colors.accent,
                      },
                    ]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                  >
                    {ch.number} · {ch.shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Barra de estado de resultados */}
        <View style={styles.statusBar}>
          <Text
            style={[styles.resultCountText, { color: palette.textMuted }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
          >
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
            {usedWhoApi ? ' · Catálogo híbrido + OMS API' : ' · Catálogo local en español'}
          </Text>
          {isLoading && <ActivityIndicator size="small" color={palette.primary} />}
        </View>

        {apiWarning && (
          <View
            style={[
              styles.warningStrip,
              { backgroundColor: palette.warningBg, borderColor: palette.warningBorder },
            ]}
          >
            <Ionicons name="information-circle-outline" size={16} color={palette.warningText} />
            <Text
              style={[styles.warningStripText, { color: palette.warningText }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {apiWarning}
            </Text>
          </View>
        )}

        {/* Lista de diagnósticos y categorías */}
        <FlatList
          data={results}
          keyExtractor={(item) => `${item.entity.source}-${item.entity.code}-${item.entity.id}`}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <EmptyStateArtwork palette={palette} variant="search" />
              <Text
                style={[styles.emptyTitle, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Sin coincidencias para «{query}»
              </Text>
              <Text
                style={[styles.emptyDesc, { color: palette.textSecondary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Pruebe con otro término clínico o sinónimo. También puede conectar sus credenciales de la API oficial de la OMS en Ajustes.
              </Text>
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
            </View>
          }
          renderItem={({ item }) => {
            const { entity, matchedField } = item;
            const chapter = getChapterByNumber(entity.chapterNumber);
            const { family, colors } = getChapterFamilyColors(
              entity.chapterNumber,
              palette.mode
            );
            const saved = bookmarkCodes.includes(entity.code);

            return (
              <Pressable
                onPress={() => onSelectEntity(entity)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
                    borderColor: palette.border,
                    borderLeftColor: colors.accent,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${entity.code}, ${entity.title}, capítulo ${entity.chapterNumber}, familia ${family.name}`}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardBadges}>
                    <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
                    <View
                      style={[
                        styles.codeBadge,
                        {
                          backgroundColor: colors.soft,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.codeBadgeText, { color: colors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {entity.code}
                      </Text>
                    </View>

                    <Text
                      style={[styles.chapterTag, { color: palette.textMuted }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Cap. {entity.chapterNumber} · {chapter?.shortTitle}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => onToggleBookmark(entity.code)}
                    style={styles.bookmarkBtn}
                    accessibilityRole="button"
                    accessibilityLabel={
                      saved
                        ? `Quitar marcador de ${entity.code}`
                        : `Guardar ${entity.code} en favoritos`
                    }
                  >
                    <Ionicons
                      name={saved ? 'bookmark' : 'bookmark-outline'}
                      size={22}
                      color={saved ? colors.accent : palette.textMuted}
                    />
                  </Pressable>
                </View>

                <Text
                  style={[styles.cardTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {renderHighlightedTitle(entity.title, query, colors.soft)}
                </Text>

                <Text
                  style={[styles.cardDefinition, { color: palette.textSecondary }]}
                  numberOfLines={2}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {entity.definition}
                </Text>

                <View style={styles.cardFooter}>
                  <View style={[styles.matchTag, { backgroundColor: palette.surfaceMuted }]}>
                    <Text
                      style={[styles.matchTagText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {family.name}
                    </Text>
                  </View>
                  {query.trim().length > 0 && (
                    <View style={[styles.matchTag, { backgroundColor: palette.surfaceMuted }]}>
                      <Text
                        style={[styles.matchTagText, { color: palette.textSecondary }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {MATCH_FIELD_LABELS[matchedField]}
                      </Text>
                    </View>
                  )}
                  {entity.postcoordinationAxes && entity.postcoordinationAxes.length > 0 && (
                    <View
                      style={[
                        styles.matchTag,
                        { backgroundColor: colors.soft, borderColor: colors.border, borderWidth: 1 },
                      ]}
                    >
                      <Text
                        style={[styles.matchTagText, { color: colors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        Postcoordinable (&)
                      </Text>
                    </View>
                  )}
                </View>
              </Pressable>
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
    gap: SPACING.sm,
    paddingRight: SPACING.sm,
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
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  resultCountText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  warningStrip: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  warningStripText: {
    flex: 1,
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.sm,
  },
  card: {
    borderRadius: RADII.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.md,
    gap: SPACING.xs,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  cardBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  codeBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  codeBadgeText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  chapterTag: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    flex: 1,
  },
  bookmarkBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  cardTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
    lineHeight: 22,
    paddingRight: SPACING.md,
  },
  cardDefinition: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
    paddingRight: SPACING.md,
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
    paddingRight: SPACING.md,
  },
  matchTag: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
  },
  matchTagText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl,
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
