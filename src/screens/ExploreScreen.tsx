import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import {
  AppPalette,
  COLOR_FAMILIES,
  CONTENT_MAX_WIDTH,
  FamilyId,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getChapterFamilyColors,
  getFamilySlice,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { EntitySummary } from '../types/icd11';

interface ExploreScreenProps {
  palette: AppPalette;
  initialFamilyFilter?: FamilyId | null;
  onClearInitialFamilyFilter?: () => void;
  onOpenEntity: (id: number) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  palette,
  initialFamilyFilter = null,
  onClearInitialFamilyFilter,
  onOpenEntity,
}) => {
  const db = useSQLiteContext();
  const [path, setPath] = useState<EntitySummary[]>([]);
  const [items, setItems] = useState<EntitySummary[]>([]);
  const [familyFilter, setFamilyFilter] = useState<FamilyId | null>(initialFamilyFilter);
  const rootScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const current = path[path.length - 1];
  const currentId = current?.id;

  useEffect(() => {
    if (initialFamilyFilter) {
      setPath([]);
      setFamilyFilter(initialFamilyFilter);
    }
  }, [initialFamilyFilter]);

  useEffect(() => {
    rootScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [familyFilter]);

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

  const handleSetFilter = (next: FamilyId | null) => {
    setFamilyFilter(next);
    if (onClearInitialFamilyFilter) {
      onClearInitialFamilyFilter();
    }
  };

  const handlePress = (item: EntitySummary) => {
    if (item.hasChildren) {
      setPath((prev) => [...prev, item]);
    } else {
      onOpenEntity(item.id);
    }
  };

  if (current) {
    const previous = path[path.length - 2];
    const { family, colors } = getChapterFamilyColors(current.chapter, palette.mode);
    const label = current.code ?? current.codeRange;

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
                      {family.name} · Capítulo {current.chapter}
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

  const visibleFamilies = familyFilter
    ? COLOR_FAMILIES.filter((f) => f.id === familyFilter)
    : COLOR_FAMILIES;

  return (
    <ScrollView
      ref={rootScrollRef}
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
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
            Los 28 capítulos oficiales (versión 2026-01) agrupados en 8 familias cromáticas con forma y número propios.
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => handleSetFilter(null)}
            style={[
              styles.filterChip,
              {
                backgroundColor: familyFilter === null ? palette.textPrimary : palette.surface,
                borderColor: familyFilter === null ? palette.textPrimary : palette.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: familyFilter === null }}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: familyFilter === null ? palette.background : palette.textPrimary },
              ]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
            >
              Todas (28)
            </Text>
          </Pressable>

          {COLOR_FAMILIES.map((family) => {
            const colors = getFamilySlice(family, palette.mode);
            const selected = familyFilter === family.id;
            return (
              <Pressable
                key={family.id}
                onPress={() => handleSetFilter(selected ? null : family.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? colors.accent : palette.surface,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Filtrar por familia ${family.name}`}
              >
                <FamilyShapeMark
                  shape={family.shape}
                  color={selected ? colors.onAccent : colors.accent}
                  size={13}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    { color: selected ? colors.onAccent : colors.accent },
                  ]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                >
                  {family.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.listPad}>
          {visibleFamilies.map((family) => {
            const colors = getFamilySlice(family, palette.mode);
            const groupChapters = items.filter((ch) =>
              family.chapters.includes(ch.chapter.toUpperCase())
            );
            return (
              <View key={family.id} style={styles.familyGroup}>
                <View style={styles.familyGroupHeader}>
                  <FamilyShapeMark shape={family.shape} color={colors.accent} size={14} />
                  <Text
                    style={[styles.familyGroupTitle, { color: colors.accent }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    {family.name.toUpperCase()} · {family.domain.toUpperCase()}
                  </Text>
                </View>

                {groupChapters.map((item) => {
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
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Capítulo ${item.chapter}, ${item.title}, familia ${family.name}`}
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
                })}
              </View>
            );
          })}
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
    gap: SPACING.md,
  },
  familyGroup: {
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  familyGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  familyGroupTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.6,
    flex: 1,
  },
  chapterCard: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    borderWidth: 1,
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
