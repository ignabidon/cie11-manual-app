import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChapterFamilyArtwork } from './art/AtelierArtworks';
import { FamilyShapeMark } from './art/FamilyShapeMark';
import {
  formatClusterCode,
  getChapterByNumber,
  getChildEntities,
  getPostcoordinationOptionsForEntity,
} from '../services/hybridRepository';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getChapterFamilyColors,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
  useReducedMotion,
} from '../theme';
import { ICD11Entity, PostcoordinationOption } from '../types/icd11';

interface DiagnosisDetailModalProps {
  entity: ICD11Entity | null;
  isBookmarked: boolean;
  palette: AppPalette;
  onClose: () => void;
  onToggleBookmark: (code: string) => void;
  onNavigateToCode: (code: string) => void;
}

const AXIS_LABELS: Record<string, string> = {
  severity: 'Gravedad (Cap. X)',
  laterality: 'Lateralidad anatómica',
  temporality: 'Curso temporal',
  diagnosisTiming: 'Momento diagnóstico',
  manifestation: 'Manifestación clínica',
};

export const DiagnosisDetailModal: React.FC<DiagnosisDetailModalProps> = ({
  entity,
  isBookmarked,
  palette,
  onClose,
  onToggleBookmark,
  onNavigateToCode,
}) => {
  const [selectedExtensions, setSelectedExtensions] = useState<PostcoordinationOption[]>([]);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setSelectedExtensions([]);
    setCopiedNotice(false);
  }, [entity?.code]);

  const chapter = useMemo(
    () => (entity ? getChapterByNumber(entity.chapterNumber) : undefined),
    [entity]
  );

  const childEntities = useMemo(
    () => (entity ? getChildEntities(entity.code) : []),
    [entity]
  );

  const axisOptions = useMemo(
    () => (entity ? getPostcoordinationOptionsForEntity(entity) : {}),
    [entity]
  );

  if (!entity) return null;

  const { family, colors } = getChapterFamilyColors(entity.chapterNumber, palette.mode);

  const finalCode = formatClusterCode({
    stemCode: entity.code,
    stemTitle: entity.title,
    extensions: selectedExtensions,
    linkedStemCodes: [],
  });

  const toggleExtension = (option: PostcoordinationOption) => {
    setSelectedExtensions((prev) => {
      const exists = prev.some((item) => item.code === option.code);
      if (exists) {
        return prev.filter((item) => item.code !== option.code);
      }
      const withoutSameAxis = prev.filter((item) => item.axis !== option.axis);
      return [...withoutSameAxis, option];
    });
  };

  const handleShareOrCopy = async () => {
    const summary = `${finalCode} — ${entity.title}\nCapítulo ${entity.chapterNumber}: ${chapter?.title ?? ''}\nDefinición CIE-11: ${entity.definition}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(`${finalCode} - ${entity.title}`);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2200);
      return;
    }
    try {
      await Share.share({
        title: `CIE-11 ${finalCode}`,
        message: summary,
      });
    } catch {
      setCopiedNotice(true);
    }
  };

  const axisEntries = Object.entries(axisOptions);

  return (
    <Modal
      visible={Boolean(entity)}
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        {/* Acento superior de familia (4 dp) */}
        <View style={[styles.familyBar, { backgroundColor: colors.accent }]} />

        {/* Barra superior de la ficha (botones >= 48x48 dp) */}
        <View
          style={[
            styles.header,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <Pressable
            onPress={onClose}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar ficha diagnóstica"
          >
            <Ionicons name="chevron-down" size={24} color={palette.textPrimary} />
          </Pressable>

          <View style={styles.headerCenter}>
            <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
            <Text
              style={[styles.headerSubtitle, { color: palette.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
            >
              Cap. {entity.chapterNumber} · {chapter?.shortTitle ?? 'CIE-11 MMS'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => onToggleBookmark(entity.code)}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={isBookmarked ? 'Quitar de guardados' : 'Guardar diagnóstico'}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={22}
                color={isBookmarked ? colors.accent : palette.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={handleShareOrCopy}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Compartir o copiar código CIE-11"
            >
              <Ionicons name="share-outline" size={22} color={palette.textPrimary} />
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.inner}>
            {/* Tarjeta principal con viñeta artística compacta arriba (nunca detrás del texto) */}
            <View
              style={[
                styles.heroCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.vignetteTop, { borderBottomColor: palette.border }]}>
                <ChapterFamilyArtwork
                  familyId={family.id}
                  palette={palette}
                  variant="vignette"
                  height={60}
                />
              </View>

              <View style={styles.heroBody}>
                <View style={styles.familyEyebrowRow}>
                  <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
                  <Text
                    style={[styles.familyEyebrowText, { color: colors.accent }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    {family.name} · Capítulo {entity.chapterNumber}
                  </Text>
                </View>

                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.codePill,
                      { backgroundColor: colors.soft, borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[styles.codePillText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {finalCode}
                    </Text>
                  </View>
                  <View style={[styles.metaBadge, { backgroundColor: palette.surfaceMuted }]}>
                    <Text
                      style={[styles.metaBadgeText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {entity.level === 'block'
                        ? 'Bloque jerárquico'
                        : entity.level === 'subcategory'
                          ? 'Subcategoría'
                          : entity.level === 'extension'
                            ? 'Extensión Cap. X'
                            : 'Categoría clínica'}
                    </Text>
                  </View>
                  <View style={[styles.metaBadge, { backgroundColor: palette.surfaceMuted }]}>
                    <Text
                      style={[styles.metaBadgeText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {entity.source === 'who-api' ? 'OMS API' : 'Offline ES'}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.title, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {entity.title}
                </Text>

                {copiedNotice && (
                  <View
                    style={[
                      styles.copiedBanner,
                      { backgroundColor: palette.successBg, borderColor: palette.successBorder },
                    ]}
                  >
                    <Ionicons name="checkmark-circle-outline" size={16} color={palette.successText} />
                    <Text
                      style={[styles.copiedText, { color: palette.successText }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Código copiado: {finalCode}
                    </Text>
                  </View>
                )}

                {entity.parentCode && (
                  <Pressable
                    onPress={() => onNavigateToCode(entity.parentCode!)}
                    style={({ pressed }) => [
                      styles.parentLink,
                      {
                        backgroundColor: pressed ? colors.soft : palette.surfaceMuted,
                        borderColor: palette.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Ir al nivel superior ${entity.parentCode}`}
                  >
                    <Ionicons name="return-up-back-outline" size={18} color={colors.accent} />
                    <Text
                      style={[styles.parentLinkText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Nivel superior: {entity.parentCode}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* Definición clínica oficial */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text
                style={[styles.sectionTitle, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Definición clínica oficial
              </Text>
              <Text
                style={[styles.bodyText, { color: palette.textSecondary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                {entity.definition}
              </Text>
            </View>

            {/* Nota de codificación OMS (color reservado de aviso) */}
            {entity.codingNote ? (
              <View
                style={[
                  styles.noteCard,
                  { backgroundColor: palette.warningBg, borderColor: palette.warningBorder },
                ]}
              >
                <View style={styles.noteHeader}>
                  <Ionicons name="information-circle" size={18} color={palette.warningText} />
                  <Text
                    style={[styles.noteTitle, { color: palette.warningText }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    Nota de codificación OMS
                  </Text>
                </View>
                <Text
                  style={[styles.noteBody, { color: palette.warningText }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {entity.codingNote}
                </Text>
              </View>
            ) : null}

            {/* Constructor interactivo de postcoordinación */}
            {axisEntries.length > 0 && entity.level !== 'block' && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.clusterHeader}>
                  <Text
                    style={[styles.sectionTitle, { color: palette.textPrimary, marginBottom: 0 }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    Postcoordinación CIE-11 (Clúster)
                  </Text>
                  {selectedExtensions.length > 0 && (
                    <Pressable
                      onPress={() => setSelectedExtensions([])}
                      style={styles.clearClusterBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Limpiar calificadores de postcoordinación"
                    >
                      <Text
                        style={[styles.clearClusterText, { color: colors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        Limpiar
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Text
                  style={[styles.helperText, { color: palette.textMuted }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  Seleccione calificadores del Capítulo X para construir el código compuesto con «&»:
                </Text>

                {/* Vista previa del código compuesto */}
                <View
                  style={[
                    styles.previewBox,
                    { backgroundColor: colors.soft, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[styles.previewLabel, { color: palette.textSecondary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    Código actual:
                  </Text>
                  <Text
                    style={[styles.previewCode, { color: colors.accent }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    {finalCode}
                  </Text>
                </View>

                {axisEntries.map(([axis, options]) => (
                  <View key={axis} style={styles.axisGroup}>
                    <Text
                      style={[styles.axisLabel, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {AXIS_LABELS[axis] ?? axis}
                    </Text>
                    <View style={styles.chipWrap}>
                      {options.map((opt) => {
                        const active = selectedExtensions.some((s) => s.code === opt.code);
                        return (
                          <Pressable
                            key={opt.code}
                            onPress={() => toggleExtension(opt)}
                            style={[
                              styles.extChip,
                              {
                                backgroundColor: active ? colors.accent : palette.surfaceMuted,
                                borderColor: active ? colors.accent : palette.border,
                              },
                            ]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={`${opt.label}, código ${opt.code}`}
                          >
                            {active && (
                              <Ionicons name="checkmark" size={16} color={colors.onAccent} />
                            )}
                            <Text
                              style={[
                                styles.extChipText,
                                { color: active ? colors.onAccent : palette.textPrimary },
                              ]}
                              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                            >
                              {opt.label} ({opt.code})
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Subcategorías o entidades hijas */}
            {childEntities.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text
                  style={[styles.sectionTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  Categorías contenidas ({childEntities.length})
                </Text>
                {childEntities.map((child) => (
                  <Pressable
                    key={child.code}
                    onPress={() => onNavigateToCode(child.code)}
                    style={({ pressed }) => [
                      styles.childRow,
                      {
                        borderTopColor: palette.border,
                        backgroundColor: pressed ? palette.surfaceMuted : 'transparent',
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir subcategoría ${child.code}, ${child.title}`}
                  >
                    <View
                      style={[
                        styles.miniCode,
                        { backgroundColor: colors.soft, borderColor: colors.border },
                      ]}
                    >
                      <Text
                        style={[styles.miniCodeText, { color: colors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {child.code}
                      </Text>
                    </View>
                    <Text
                      style={[styles.childTitle, { color: palette.textPrimary }]}
                      numberOfLines={2}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {child.title}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                  </Pressable>
                ))}
              </View>
            )}

            {/* Inclusiones */}
            {entity.inclusions.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text
                  style={[styles.sectionTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  Incluye / Términos comprendidos
                </Text>
                {entity.inclusions.map((inc, idx) => (
                  <View key={`${inc}-${idx}`} style={styles.bulletRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={colors.accent} />
                    <Text
                      style={[styles.bulletText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {inc}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Exclusiones (color reservado de error/alerta) */}
            {entity.exclusions.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text
                  style={[styles.sectionTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  Excluye (diagnóstico diferencial CIE-11)
                </Text>
                {entity.exclusions.map((exc, idx) => (
                  <Pressable
                    key={`${exc.targetCode}-${idx}`}
                    onPress={() => onNavigateToCode(exc.targetCode)}
                    style={({ pressed }) => [
                      styles.exclusionRow,
                      {
                        backgroundColor: palette.dangerBg,
                        borderColor: palette.dangerBorder,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Exclusión: ${exc.label}, ir al código ${exc.targetCode}`}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.exclusionLabel, { color: palette.dangerText }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                      >
                        {exc.label}
                      </Text>
                      <Text
                        style={[styles.exclusionTarget, { color: palette.dangerText }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        Ir al código {exc.targetCode}
                      </Text>
                    </View>
                    <Ionicons name="open-outline" size={18} color={palette.dangerText} />
                  </Pressable>
                ))}
              </View>
            )}

            {/* Sinónimos e índice */}
            {entity.synonyms.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text
                  style={[styles.sectionTitle, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  Sinónimos y términos del índice
                </Text>
                <View style={styles.chipWrap}>
                  {entity.synonyms.map((syn, idx) => (
                    <View
                      key={`${syn}-${idx}`}
                      style={[styles.synonymTag, { backgroundColor: palette.surfaceMuted }]}
                    >
                      <Text
                        style={[styles.synonymText, { color: palette.textSecondary }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                      >
                        {syn}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Metadatos OMS Foundation */}
            <View style={styles.footerMeta}>
              <Text
                style={[styles.footerMetaText, { color: palette.textMuted }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                URI Fundación OMS: {entity.foundationUri}
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  familyBar: {
    height: 4,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  headerSubtitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl + 8,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    gap: SPACING.md,
  },
  heroCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  vignetteTop: {
    borderBottomWidth: 1,
  },
  heroBody: {
    padding: SPACING.lg,
    gap: SPACING.sm,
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
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  codePill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  codePillText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 18,
    letterSpacing: 0.4,
  },
  metaBadge: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADII.sm,
  },
  metaBadgeText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  title: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 22,
    lineHeight: 29,
  },
  copiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  copiedText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  parentLink: {
    minHeight: TOUCH_TARGET_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  parentLinkText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  sectionCard: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    marginBottom: 2,
  },
  bodyText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 16,
    lineHeight: 24,
  },
  noteCard: {
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    gap: SPACING.xs,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  noteTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  noteBody: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
  },
  clusterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  clearClusterBtn: {
    minHeight: TOUCH_TARGET_MIN,
    minWidth: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearClusterText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  helperText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 19,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  previewLabel: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  previewCode: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 16,
  },
  axisGroup: {
    marginTop: SPACING.xs,
    gap: SPACING.xs,
  },
  axisLabel: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  extChip: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  extChipText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  childRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
  },
  miniCode: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  miniCodeText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  childTitle: {
    flex: 1,
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  bulletText: {
    flex: 1,
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 22,
  },
  exclusionRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  exclusionLabel: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  exclusionTarget: {
    fontFamily: FONT_KEYS.mono,
    fontWeight: 'normal',
    fontSize: 12,
    marginTop: 2,
  },
  synonymTag: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADII.sm,
  },
  synonymText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
  },
  footerMeta: {
    paddingHorizontal: SPACING.xs,
    paddingTop: SPACING.xs,
  },
  footerMetaText: {
    fontFamily: FONT_KEYS.mono,
    fontWeight: 'normal',
    fontSize: 12,
  },
});
