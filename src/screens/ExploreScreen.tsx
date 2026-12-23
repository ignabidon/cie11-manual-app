import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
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
  ChaptersGalleryBanner,
} from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import { EntityRow } from '../components/EntityRow';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getChapters, getChildren } from '../services/catalog';
import { normalizeText } from '../services/searchText';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getChapterFamilyColors,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { EntitySummary } from '../types/icd11';

type ChapterRangeKey = 'all' | '01-08' | '09-16' | '17-23' | '24-X';

const CHAPTER_RANGES: Array<{
  key: ChapterRangeKey;
  label: string;
  chapters?: Set<string>;
}> = [
  { key: 'all', label: 'Todos (28)' },
  {
    key: '01-08',
    label: 'Cap. 01–08',
    chapters: new Set(['01', '02', '03', '04', '05', '06', '07', '08']),
  },
  {
    key: '09-16',
    label: 'Cap. 09–16',
    chapters: new Set(['09', '10', '11', '12', '13', '14', '15', '16']),
  },
  {
    key: '17-23',
    label: 'Cap. 17–23',
    chapters: new Set(['17', '18', '19', '20', '21', '22', '23']),
  },
  {
    key: '24-X',
    label: 'Cap. 24–26, V, X',
    chapters: new Set(['24', '25', '26', 'V', 'X']),
  },
];

interface ExploreScreenProps {
  palette: AppPalette;
  initialChapter?: EntitySummary | null;
  onClearInitialChapter?: () => void;
  onOpenEntity: (id: number) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  palette,
  initialChapter = null,
  onClearInitialChapter,
  onOpenEntity,
}) => {
  const db = useSQLiteContext();
  const [path, setPath] = useState<EntitySummary[]>(() =>
    initialChapter ? [initialChapter] : []
  );
  const [items, setItems] = useState<EntitySummary[]>([]);
  const [rangeFilter, setRangeFilter] = useState<ChapterRangeKey>('all');
  const [chapterQuery, setChapterQuery] = useState('');
  const rootScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const current = path[path.length - 1];
  const currentId = current?.id;

  useEffect(() => {
    if (initialChapter) {
      setPath([initialChapter]);
      setRangeFilter('all');
      setChapterQuery('');
      onClearInitialChapter?.();
    }
  }, [initialChapter, onClearInitialChapter]);

  useEffect(() => {
    rootScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [rangeFilter]);

  useEffect(() => {
    let active = true;
    const load = currentId === undefined ? getChapters(db) : getChildren(db, currentId);
    load.then((next) => {
      if (active) setItems(next);
    });
    return () => {
      active = false;
    };
  }, [db, currentId]);

  useEffect(() => {
    if (currentId === undefined) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setPath((prev) => prev.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [currentId]);

  const handlePress = (item: EntitySummary) => {
    if (item.hasChildren) {
      setPath((prev) => [...prev, item]);
    } else {
      onOpenEntity(item.id);
    }
  };

  const handleQueryChange = (text: string) => {
    setChapterQuery(text);
    if (text.trim().length > 0 && rangeFilter !== 'all') {
      setRangeFilter('all');
    }
  };

  const handleSelectRange = (key: ChapterRangeKey) => {
    setRangeFilter(key);
    if (chapterQuery.length > 0) {
      setChapterQuery('');
    }
  };

  const filteredChapters = useMemo(() => {
    if (currentId !== undefined) return [];
    const trimmed = chapterQuery.trim();
    if (trimmed.length > 0) {
      const words = normalizeText(trimmed).split(/\s+/).filter(Boolean);
      return items.filter((ch) => {
        const haystack = normalizeText(
          [
            ch.chapter,
            ch.codeRange ?? '',
            ch.title,
            CHAPTER_STYLES[ch.chapter]?.shortTitle ?? '',
          ].join(' ')
        );
        return words.every((w) => haystack.includes(w));
      });
    }
    const activeRange = CHAPTER_RANGES.find((r) => r.key === rangeFilter);
    if (!activeRange?.chapters) return items;
    return items.filter((ch) => activeRange.chapters!.has(ch.chapter.toUpperCase()));
  }, [currentId, items, chapterQuery, rangeFilter]);

  if (current) {
    const previous = path[path.length - 2];
    const { family, colors } = getChapterFamilyColors(current.chapter, palette.mode);
    const label = current.code ?? current.codeRange;
    const eyebrowText =
      current.kind === 'chapter'
        ? `Capítulo ${current.chapter}`
        : `Capítulo ${current.chapter} · ${CHAPTER_STYLES[current.chapter]?.shortTitle ?? 'CIE-11'}`;

    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={styles.innerColumn}>
          <FlatList
            key={String(current.id)}
            data={items}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.drillList}
            ListHeaderComponent={
              <View style={styles.drillHeaderOuter}>
                <ChapterFamilyArtwork
                  familyId={family.id}
                  palette={palette}
                  variant={current.kind === 'chapter' ? 'header' : 'vignette'}
                  height={current.kind === 'chapter' ? 126 : 64}
                />

                <View
                  style={[
                    styles.drillHeaderBody,
                    { backgroundColor: palette.surface, borderBottomColor: palette.border },
                  ]}
                >
                  <Pressable
                    onPress={() => setPath((prev) => prev.slice(0, -1))}
                    style={({ pressed }) => [
                      styles.backButton,
                      { backgroundColor: pressed ? palette.surfaceMuted : 'transparent' },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Volver al nivel anterior"
                  >
                    <Ionicons name="arrow-back" size={20} color={colors.accent} />
                    <Text
                      style={[styles.backText, { color: colors.accent }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {previous?.title ?? 'Todos los capítulos'}
                    </Text>
                  </Pressable>

                  <View style={styles.familyEyebrowRow}>
                    <FamilyShapeMark shape={family.shape} color={colors.accent} size={14} />
                    <Text
                      style={[styles.familyEyebrowText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {eyebrowText}
                    </Text>
                  </View>

                  <Text
                    style={[
                      current.kind === 'chapter' ? styles.chapterFullTitle : styles.nodeTitle,
                      { color: palette.textPrimary },
                    ]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {current.title}
                  </Text>

                  <View style={styles.headerActionRow}>
                    {label ? (
                      <View
                        style={[
                          styles.rangeChip,
                          { backgroundColor: colors.soft, borderColor: colors.border },
                        ]}
                      >
                        <Text
                          style={[styles.rangeLabel, { color: colors.accent }]}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                        >
                          {label}
                        </Text>
                      </View>
                    ) : null}

                    <Pressable
                      onPress={() => onOpenEntity(current.id)}
                      style={({ pressed }) => [
                        styles.detailButton,
                        {
                          backgroundColor: pressed ? colors.accent : colors.soft,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Ver ficha completa de ${current.title}`}
                    >
                      <Ionicons
                        name="document-text-outline"
                        size={17}
                        color={colors.accent}
                      />
                      <Text
                        style={[styles.detailText, { color: colors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        Ver ficha
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.rowWrap}>
                <EntityRow
                  entity={item}
                  palette={palette}
                  onPress={() => handlePress(item)}
                  trailing={
                    <Ionicons
                      name={item.hasChildren ? 'chevron-forward' : 'document-text-outline'}
                      size={19}
                      color={palette.textMuted}
                    />
                  }
                />
              </View>
            )}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      ref={rootScrollRef}
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.inner}>
        <ChaptersGalleryBanner palette={palette} height={88} />

        <View style={styles.dirHeader}>
          <Text
            style={[styles.introTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Capítulos del CIE-11
          </Text>
          <Text
            style={[styles.introSubtitle, { color: palette.textSecondary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Los 28 capítulos oficiales de la CIE-11 (versión 2026-01) en orden numérico. El color y la forma acompañan cada capítulo como referencia visual.
          </Text>
        </View>

        <View style={styles.searchWrap}>
          <View
            style={[
              styles.searchInputRow,
              { backgroundColor: palette.surface, borderColor: palette.borderStrong },
            ]}
          >
            <Ionicons name="search-outline" size={19} color={palette.textMuted} />
            <TextInput
              nativeID="chapters-filter"
              value={chapterQuery}
              onChangeText={handleQueryChange}
              placeholder="Filtrar capítulo por número, código o tema…"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Filtrar capítulo por número, código o tema"
            />
            {chapterQuery.length > 0 && (
              <Pressable
                onPress={() => setChapterQuery('')}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar filtro de capítulos"
              >
                <Ionicons name="close-circle" size={21} color={palette.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {CHAPTER_RANGES.map((range) => {
            const selected = chapterQuery.trim().length === 0 && rangeFilter === range.key;
            return (
              <Pressable
                key={range.key}
                onPress={() => handleSelectRange(range.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? palette.textPrimary : palette.surface,
                    borderColor: selected ? palette.textPrimary : palette.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Mostrar ${range.label}`}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: selected ? palette.background : palette.textPrimary },
                  ]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                >
                  {range.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.listPad}>
          {filteredChapters.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text
                style={[styles.emptyTitle, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Sin capítulos que coincidan con «{chapterQuery}»
              </Text>
              <Pressable
                onPress={() => {
                  setChapterQuery('');
                  setRangeFilter('all');
                }}
                style={({ pressed }) => [
                  styles.resetBtn,
                  {
                    backgroundColor: pressed ? palette.primarySoft : palette.surfaceMuted,
                    borderColor: palette.borderStrong,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Mostrar los 28 capítulos"
              >
                <Text
                  style={[styles.resetBtnText, { color: palette.primary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                >
                  Mostrar los 28 capítulos
                </Text>
              </Pressable>
            </View>
          ) : (
            filteredChapters.map((item) => {
              const { family, colors } = getChapterFamilyColors(item.chapter, palette.mode);
              const shortTitle = CHAPTER_STYLES[item.chapter]?.shortTitle;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handlePress(item)}
                  style={({ pressed }) => [
                    styles.chapterCard,
                    {
                      backgroundColor: pressed ? colors.soft : palette.surface,
                      borderColor: palette.border,
                      borderLeftColor: colors.accent,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Capítulo ${item.chapter}, ${item.title}`}
                >
                  <View
                    style={[
                      styles.chapterNumberBadge,
                      { backgroundColor: colors.soft, borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[styles.chapterNumberText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                    >
                      {item.chapter}
                    </Text>
                  </View>

                  <View style={styles.chapterCardBody}>
                    <View style={styles.chapterMetaRow}>
                      <FamilyShapeMark shape={family.shape} color={colors.accent} size={12} />
                      {item.codeRange ? (
                        <Text
                          style={[styles.codeRangePill, { color: colors.accent }]}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                        >
                          {item.codeRange}
                        </Text>
                      ) : null}
                      {shortTitle ? (
                        <Text
                          style={[styles.shortLabel, { color: palette.textMuted }]}
                          numberOfLines={1}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                        >
                          {shortTitle}
                        </Text>
                      ) : null}
                    </View>

                    <Text
                      style={[styles.chapterCardTitle, { color: palette.textPrimary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {item.title}
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
                </Pressable>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  innerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  scrollContent: {
    paddingBottom: SPACING.xxxl,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
  },
  dirHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.xs,
  },
  introTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 34,
  },
  introSubtitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
  },
  searchWrap: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.lg,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    minHeight: TOUCH_TARGET_MIN,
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
  filterRow: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  filterChip: {
    minHeight: TOUCH_TARGET_MIN,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  filterChipText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  listPad: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  emptyCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.md,
  },
  emptyTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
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
  chapterCard: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  chapterNumberBadge: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterNumberText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 15,
  },
  chapterCardBody: {
    flex: 1,
    gap: 4,
  },
  chapterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  codeRangePill: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  shortLabel: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    flexShrink: 1,
  },
  chapterCardTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 20,
  },
  drillList: {
    paddingBottom: SPACING.xxxl,
    gap: SPACING.sm,
  },
  drillHeaderOuter: {
    marginBottom: SPACING.sm,
  },
  drillHeaderBody: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  backButton: {
    minHeight: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    marginLeft: -SPACING.sm,
    gap: SPACING.xs,
    maxWidth: '100%',
  },
  backText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    flexShrink: 1,
  },
  familyEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  familyEyebrowText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.4,
  },
  chapterFullTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 24,
    lineHeight: 30,
  },
  nodeTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 20,
    lineHeight: 26,
  },
  headerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  rangeChip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  rangeLabel: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  detailButton: {
    minHeight: TOUCH_TARGET_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  detailText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  rowWrap: {
    paddingHorizontal: SPACING.lg,
  },
});
