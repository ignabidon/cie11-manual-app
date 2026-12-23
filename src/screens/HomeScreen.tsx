import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { HomeHeroArtwork } from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import { getByCodes } from '../services/catalog';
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
import { EntitySummary, RecentConsultation } from '../types/icd11';

interface HomeScreenProps {
  palette: AppPalette;
  bookmarkCodes: string[];
  recentConsultations: RecentConsultation[];
  onGoToSearch: () => void;
  onSelectFamily: (familyId: FamilyId) => void;
  onOpenCode: (code: string) => void;
  onOpenAbout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  palette,
  bookmarkCodes,
  recentConsultations,
  onGoToSearch,
  onSelectFamily,
  onOpenCode,
  onOpenAbout,
}) => {
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const singleColumn = width < 340;
  const cardWidth = singleColumn ? '100%' : '48.5%';
  const [fallbackSaved, setFallbackSaved] = useState<EntitySummary[]>([]);

  useEffect(() => {
    if (recentConsultations.length > 0 || bookmarkCodes.length === 0) {
      setFallbackSaved([]);
      return;
    }
    let active = true;
    getByCodes(db, bookmarkCodes.slice(0, 3)).then((rows) => {
      if (active) setFallbackSaved(rows);
    });
    return () => {
      active = false;
    };
  }, [db, recentConsultations.length, bookmarkCodes]);

  const continueItems = React.useMemo(() => {
    if (recentConsultations.length > 0) {
      return recentConsultations.slice(0, 3).map((item) => ({
        code: item.code,
        title: item.title,
        chapterNumber: item.chapterNumber,
        label: 'Reciente',
      }));
    }
    const byCode = Object.fromEntries(
      fallbackSaved.filter((e) => e.code).map((e) => [e.code!.toUpperCase(), e])
    );
    return bookmarkCodes
      .slice(0, 3)
      .map((code) => {
        const entity = byCode[code.toUpperCase()];
        if (!entity || !entity.code) return null;
        return {
          code: entity.code,
          title: entity.title,
          chapterNumber: entity.chapter,
          label: 'Guardado',
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [recentConsultations, bookmarkCodes, fallbackSaved]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.inner}>
        {/* Obra principal de portada — el texto nunca se superpone sobre el arte */}
        <View
          style={
            width >= 600
              ? { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }
              : undefined
          }
        >
          <HomeHeroArtwork
            palette={palette}
            height={width >= 600 ? 220 : 184}
            wide={width >= 600}
          />
        </View>

        <View style={styles.body}>
          <Text
            style={[styles.heroTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Manual CIE-11
          </Text>
          <Text
            style={[styles.heroSubtitle, { color: palette.textSecondary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            CIE-11 MMS 2026-01 completa en español, sin conexión. Recorre capítulos, fichas oficiales y códigos compuestos con calma.
          </Text>

          {/* Acceso directo a búsqueda (>= 54 dp) */}
          <Pressable
            onPress={onGoToSearch}
            style={({ pressed }) => [
              styles.searchTrigger,
              {
                backgroundColor: palette.surface,
                borderColor: pressed ? palette.primary : palette.borderStrong,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Buscar código, síntoma o diagnóstico en CIE-11"
          >
            <Ionicons name="search-outline" size={20} color={palette.textMuted} />
            <Text
              style={[styles.searchTriggerText, { color: palette.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              Buscar código, diagnóstico o sigla…
            </Text>
          </Pressable>

          {/* Bloque: Seguir consultando */}
          {continueItems.length > 0 && (
            <View style={styles.section}>
              <Text
                style={[styles.sectionKicker, { color: palette.textMuted }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                SEGUIR CONSULTANDO
              </Text>
              <View style={styles.continueList}>
                {continueItems.map((item) => {
                  const { family, colors } = getChapterFamilyColors(
                    item.chapterNumber,
                    palette.mode
                  );
                  return (
                    <Pressable
                      key={`${item.code}-${item.label}`}
                      onPress={() => onOpenCode(item.code)}
                      style={({ pressed }) => [
                        styles.continueRow,
                        {
                          backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
                          borderColor: palette.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir ${item.code}, ${item.title}, capítulo ${item.chapterNumber}, familia ${family.name}`}
                    >
                      <FamilyShapeMark shape={family.shape} color={colors.accent} size={14} />
                      <View
                        style={[
                          styles.codeChip,
                          { backgroundColor: colors.soft, borderColor: colors.border },
                        ]}
                      >
                        <Text
                          style={[styles.codeChipText, { color: colors.accent }]}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                        >
                          {item.code}
                        </Text>
                      </View>
                      <View style={styles.continueTextWrap}>
                        <Text
                          style={[styles.continueTitle, { color: palette.textPrimary }]}
                          numberOfLines={2}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[styles.continueMeta, { color: palette.textMuted }]}
                          maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                        >
                          Cap. {item.chapterNumber} · {family.name} · {item.label}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Bloque: 8 salas cromáticas */}
          <View style={styles.section}>
            <Text
              style={[styles.sectionKicker, { color: palette.textMuted }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              OCHO SALAS DEL MANUAL (28 CAPÍTULOS)
            </Text>
            <View style={styles.familiesGrid}>
              {COLOR_FAMILIES.map((family) => {
                const colors = getFamilySlice(family, palette.mode);
                return (
                  <Pressable
                    key={family.id}
                    onPress={() => onSelectFamily(family.id)}
                    style={({ pressed }) => [
                      styles.familyTile,
                      {
                        width: cardWidth,
                        backgroundColor: pressed ? colors.soft : palette.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Familia ${family.name}, ${family.domain}, capítulos ${family.chapters.join(', ')}`}
                  >
                    <View style={styles.familyTileTop}>
                      <View style={[styles.familyDotWrap, { backgroundColor: colors.soft }]}>
                        <FamilyShapeMark shape={family.shape} color={colors.accent} size={14} />
                      </View>
                      <Text
                        style={[styles.familyTileName, { color: colors.accent }]}
                        numberOfLines={1}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {family.name}
                      </Text>
                    </View>
                    <Text
                      style={[styles.familyTileDomain, { color: palette.textPrimary }]}
                      numberOfLines={2}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {family.domain}
                    </Text>
                    <Text
                      style={[styles.familyTileCaps, { color: palette.textMuted }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Caps. {family.chapters.join(' · ')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Pie discreto con acceso a atribución y avisos */}
          <View
            style={[
              styles.footerCard,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <Text
              style={[styles.footerText, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Versión 2026-01 completa guardada en el dispositivo para consulta 100 % sin conexión.
            </Text>
            <Pressable
              onPress={onOpenAbout}
              style={({ pressed }) => [
                styles.footerBtn,
                {
                  backgroundColor: pressed ? palette.primarySoft : palette.surface,
                  borderColor: palette.borderStrong,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Abrir fuente, licencia CIE-11 y avisos legales"
            >
              <Ionicons name="information-circle-outline" size={19} color={palette.primary} />
              <Text
                style={[styles.footerBtnText, { color: palette.primary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                Fuente, licencia CIE-11 y avisos
              </Text>
            </Pressable>
          </View>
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
  body: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    gap: SPACING.lg,
  },
  heroTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 22,
    marginTop: -SPACING.sm,
  },
  searchTrigger: {
    minHeight: 54,
    borderRadius: RADII.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  searchTriggerText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    flex: 1,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionKicker: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.7,
  },
  continueList: {
    gap: SPACING.sm,
  },
  continueRow: {
    minHeight: 58,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  codeChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  codeChipText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  continueTextWrap: {
    flex: 1,
    gap: 2,
  },
  continueTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 19,
  },
  continueMeta: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
  },
  familiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  familyTile: {
    minHeight: 78,
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  familyTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  familyDotWrap: {
    width: 26,
    height: 26,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyTileName: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
    flex: 1,
  },
  familyTileDomain: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 18,
  },
  familyTileCaps: {
    fontFamily: FONT_KEYS.mono,
    fontWeight: 'normal',
    fontSize: 12,
  },
  footerCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  footerText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 19,
  },
  footerBtn: {
    minHeight: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  footerBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
});
