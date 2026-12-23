import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ChapterFamilyArtwork,
  ChaptersGalleryBanner,
} from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import {
  getAllChapters,
  getLocalEntitiesByChapter,
} from '../services/hybridRepository';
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
import { ICD11Chapter, ICD11Entity } from '../types/icd11';

interface ChaptersScreenProps {
  palette: AppPalette;
  initialFamilyFilter?: FamilyId | null;
  onClearInitialFamilyFilter?: () => void;
  onSelectEntity: (entity: ICD11Entity) => void;
}

export const ChaptersScreen: React.FC<ChaptersScreenProps> = ({
  palette,
  initialFamilyFilter = null,
  onClearInitialFamilyFilter,
  onSelectEntity,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<ICD11Chapter | null>(null);
  const [familyFilter, setFamilyFilter] = useState<FamilyId | null>(initialFamilyFilter);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chapters = getAllChapters();

  useEffect(() => {
    if (initialFamilyFilter) {
      setSelectedChapter(null);
      setFamilyFilter(initialFamilyFilter);
    }
  }, [initialFamilyFilter]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [selectedChapter?.number, familyFilter]);

  const handleSetFilter = (next: FamilyId | null) => {
    setFamilyFilter(next);
    if (onClearInitialFamilyFilter) {
      onClearInitialFamilyFilter();
    }
  };

  if (selectedChapter) {
    const chapterEntities = getLocalEntitiesByChapter(selectedChapter.number);
    const { family, colors } = getChapterFamilyColors(
      selectedChapter.number,
      palette.mode
    );

    return (
      <ScrollView
        ref={scrollRef}
        style={[styles.container, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.inner}>
          {/* Arte de la familia del capítulo — siempre arriba, nunca detrás del texto */}
          <ChapterFamilyArtwork
            familyId={family.id}
            palette={palette}
            variant="header"
            height={128}
          />

          <View
            style={[
              styles.chapterDetailHeader,
              { backgroundColor: palette.surface, borderBottomColor: palette.border },
            ]}
          >
            <Pressable
              onPress={() => setSelectedChapter(null)}
              style={({ pressed }) => [
                styles.backButton,
                { backgroundColor: pressed ? palette.surfaceMuted : 'transparent' },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Volver a los 28 capítulos"
            >
              <Ionicons name="arrow-back" size={20} color={colors.accent} />
              <Text
                style={[styles.backText, { color: colors.accent }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                Todos los capítulos
              </Text>
            </Pressable>

            <View style={styles.familyEyebrowRow}>
              <FamilyShapeMark shape={family.shape} color={colors.accent} size={14} />
              <Text
                style={[styles.familyEyebrowText, { color: colors.accent }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                {family.name} · Capítulo {selectedChapter.number}
              </Text>
            </View>

            <Text
              style={[styles.chapterFullTitle, { color: palette.textPrimary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {selectedChapter.title}
            </Text>

            <View style={[styles.rangeChip, { backgroundColor: colors.soft, borderColor: colors.border }]}>
              <Text
                style={[styles.rangeLabel, { color: colors.accent }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                Rango MMS: {selectedChapter.codeRange}
              </Text>
            </View>

            <Text
              style={[styles.chapterSummary, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {selectedChapter.summary}
            </Text>
          </View>

          <View style={styles.listPad}>
            {chapterEntities.map((item) => {
              const indent = item.level === 'subcategory' ? 20 : item.parentCode ? 10 : 0;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectEntity(item)}
                  style={({ pressed }) => [
                    styles.entityRow,
                    {
                      backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
                      borderColor: palette.border,
                      borderLeftColor: colors.accent,
                      marginLeft: indent,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.code}, ${item.title}`}
                >
                  <View style={styles.entityRowTop}>
                    <View
                      style={[
                        styles.entityCodePill,
                        {
                          backgroundColor: item.level === 'block' ? colors.soft : palette.codeBg,
                          borderColor: item.level === 'block' ? colors.border : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.entityCodeText,
                          {
                            color: item.level === 'block' ? colors.accent : palette.codeText,
                          },
                        ]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {item.code}
                      </Text>
                    </View>

                    <Text
                      style={[styles.levelText, { color: palette.textMuted }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {item.level === 'block'
                        ? 'Bloque'
                        : item.level === 'subcategory'
                          ? 'Subcategoría'
                          : item.level === 'extension'
                            ? 'Extensión'
                            : 'Categoría'}
                    </Text>
                  </View>

                  <Text
                    style={[styles.entityTitle, { color: palette.textPrimary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.entityDef, { color: palette.textSecondary }]}
                    numberOfLines={2}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {item.definition}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    );
  }

  const visibleFamilies = familyFilter
    ? COLOR_FAMILIES.filter((f) => f.id === familyFilter)
    : COLOR_FAMILIES;

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.inner}>
        {/* Galería panorámica de las 8 salas */}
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
            28 capítulos oficiales agrupados en 8 familias cromáticas con forma y número propios.
          </Text>
        </View>

        {/* Filtro horizontal por familias (>= 48 dp) */}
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

        {/* Listado agrupado por familia */}
        <View style={styles.listPad}>
          {visibleFamilies.map((family) => {
            const colors = getFamilySlice(family, palette.mode);
            const groupChapters = chapters.filter((ch) =>
              family.chapters.includes(ch.number.toUpperCase())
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
                  const count = getLocalEntitiesByChapter(item.number).length;
                  return (
                    <Pressable
                      key={item.number}
                      onPress={() => setSelectedChapter(item)}
                      style={({ pressed }) => [
                        styles.chapterCard,
                        {
                          backgroundColor: pressed ? colors.soft : palette.surface,
                          borderColor: palette.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Capítulo ${item.number}, ${item.title}, rango ${item.codeRange}, familia ${family.name}`}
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
                          {item.number}
                        </Text>
                      </View>

                      <View style={styles.chapterCardBody}>
                        <View style={styles.chapterMetaRow}>
                          <Text
                            style={[styles.codeRangePill, { color: colors.accent }]}
                            maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                          >
                            {item.codeRange}
                          </Text>
                          <Text
                            style={[styles.countLabel, { color: palette.textMuted }]}
                            maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                          >
                            {count} {count === 1 ? 'entrada' : 'entradas'}
                          </Text>
                        </View>

                        <Text
                          style={[styles.chapterCardTitle, { color: palette.textPrimary }]}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                        >
                          {item.title}
                        </Text>

                        <Text
                          style={[styles.chapterCardSummary, { color: palette.textSecondary }]}
                          numberOfLines={2}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                        >
                          {item.summary}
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
    minHeight: 76,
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
    gap: 3,
  },
  chapterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  codeRangePill: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  countLabel: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
  },
  chapterCardTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 20,
  },
  chapterCardSummary: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18,
  },
  chapterDetailHeader: {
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
  },
  backText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  familyEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  familyEyebrowText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  chapterFullTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 24,
    lineHeight: 30,
  },
  rangeChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  rangeLabel: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  chapterSummary: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
  },
  entityRow: {
    minHeight: 64,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  entityRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  entityCodePill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  entityCodeText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  levelText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
  },
  entityTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 21,
  },
  entityDef: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 19,
  },
});
