import React, { useEffect, useRef, useState } from 'react';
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
import { useSQLiteContext } from 'expo-sqlite';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { formatCluster, getChildren, toggleValue } from '../services/catalog';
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
import {
  Entity,
  EntityKind,
  EntityReference,
  EntitySummary,
  PostcoordinationAxis,
  SelectedValue,
} from '../types/icd11';
import { ChapterFamilyArtwork } from './art/AtelierArtworks';
import { FamilyShapeMark } from './art/FamilyShapeMark';
import { AxisPicker } from './AxisPicker';
import { Postcoordination } from './Postcoordination';

interface DiagnosisDetailModalProps {
  entity: Entity | null;
  /** Cuántas fichas hay abiertas, contando esta. */
  depth: number;
  openAxis: PostcoordinationAxis | null;
  onChangeAxis: (axis: PostcoordinationAxis | null) => void;
  isBookmarked: boolean;
  palette: AppPalette;
  onBack: () => void;
  onClose: () => void;
  onToggleBookmark: (code: string) => void;
  onOpenEntity: (id: number) => void;
}

const KIND_LABELS: Record<EntityKind, string> = {
  chapter: 'Capítulo',
  block: 'Bloque',
  window: 'Agrupación',
  category: 'Categoría clínica',
};

const MAX_INDEX_TERMS = 30;

export const DiagnosisDetailModal: React.FC<DiagnosisDetailModalProps> = ({
  entity,
  depth,
  openAxis,
  onChangeAxis: setOpenAxis,
  isBookmarked,
  palette,
  onBack,
  onClose,
  onToggleBookmark,
  onOpenEntity,
}) => {
  const db = useSQLiteContext();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<SelectedValue[]>([]);
  const [children, setChildren] = useState<EntitySummary[]>([]);
  const [showAllTerms, setShowAllTerms] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const entityId = entity?.id;
  /** Lo que se recupera de cada ficha al volver a ella, según su profundidad. */
  const visits = useRef<Array<{ scroll: number; selected: SelectedValue[] }>>([]);
  const lastDepth = useRef(0);
  const pendingScroll = useRef(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const changeSelected = (next: SelectedValue[]) => {
    setSelected(next);
    if (visits.current[depth]) visits.current[depth].selected = next;
  };

  useEffect(() => {
    const visit = (depth < lastDepth.current && visits.current[depth]) || {
      scroll: 0,
      selected: [],
    };
    lastDepth.current = depth;
    visits.current = visits.current.slice(0, depth);
    visits.current[depth] = visit;
    pendingScroll.current = visit.scroll;
    setSelected(visit.selected);
    setChildren([]);
    setShowAllTerms(false);
    setCopiedNotice(false);
    if (entityId === undefined) return;
    let active = true;
    getChildren(db, entityId).then((next) => {
      if (active) setChildren(next);
    });
    return () => {
      active = false;
    };
  }, [db, entityId, depth]);

  if (!entity) return null;

  const { family, colors } = getChapterFamilyColors(entity.chapter, palette.mode);
  const code = entity.kind === 'category' ? entity.code : null;
  const finalCode = code ? formatCluster(code, selected) : null;
  const heading = finalCode ?? entity.codeRange;
  const indexTerms = showAllTerms
    ? entity.indexTerms
    : entity.indexTerms.slice(0, MAX_INDEX_TERMS);

  const handleShareOrCopy = async () => {
    const lines = [
      [finalCode, entity.title].filter(Boolean).join(' - '),
      ...selected.map((item) => `${item.code}: ${item.title}`),
    ];
    const summary = `${lines.join('\n')}\nFuente: CIE-11, OMS, versión 2026-01. ${entity.uri}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(summary);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2200);
      return;
    }
    try {
      await Share.share({
        title: `CIE-11 ${finalCode ?? entity.title}`,
        message: summary,
      });
    } catch {
      setCopiedNotice(true);
    }
  };

  const renderReferences = (
    title: string,
    items: EntityReference[],
    tone: 'danger' | 'neutral'
  ) =>
    items.length > 0 ? (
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
          {title}
        </Text>
        {items.map((item, idx) =>
          tone === 'danger' ? (
            <Pressable
              key={`${item.label}-${idx}`}
              disabled={item.id === null}
              onPress={() => item.id !== null && onOpenEntity(item.id)}
              accessibilityRole={item.id !== null ? 'link' : undefined}
              style={({ pressed }) => [
                styles.exclusionRow,
                {
                  backgroundColor: palette.dangerBg,
                  borderColor: palette.dangerBorder,
                  opacity: pressed && item.id !== null ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[styles.exclusionLabel, { color: palette.dangerText }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                {item.label}
              </Text>
              {item.id !== null ? (
                <Ionicons name="open-outline" size={18} color={palette.dangerText} />
              ) : null}
            </Pressable>
          ) : (
            <Pressable
              key={`${item.label}-${idx}`}
              disabled={item.id === null}
              onPress={() => item.id !== null && onOpenEntity(item.id)}
              accessibilityRole={item.id !== null ? 'link' : undefined}
              style={({ pressed }) => [
                styles.childRow,
                {
                  borderTopColor: palette.border,
                  backgroundColor: pressed && item.id !== null ? palette.surfaceMuted : 'transparent',
                },
              ]}
            >
              <Text
                style={[styles.childTitle, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                {item.label}
              </Text>
              {item.id !== null ? (
                <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
              ) : null}
            </Pressable>
          )
        )}
      </View>
    ) : null;

  return (
    <Modal
      visible={Boolean(entity)}
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="pageSheet"
      onRequestClose={onBack}
    >
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={[styles.familyBar, { backgroundColor: colors.accent }]} />

        {/* Barra superior de la ficha */}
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
            <Ionicons
              name={depth > 1 ? 'close' : 'chevron-down'}
              size={24}
              color={palette.textPrimary}
            />
          </Pressable>
          {depth > 1 ? (
            <Pressable
              onPress={onBack}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Volver a la ficha anterior"
            >
              <Ionicons name="arrow-back" size={23} color={palette.textPrimary} />
            </Pressable>
          ) : null}

          <View style={styles.headerCenter}>
            <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
            <Text
              style={[styles.headerSubtitle, { color: palette.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
            >
              Cap. {entity.chapter} · {CHAPTER_STYLES[entity.chapter]?.shortTitle ?? 'CIE-11'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            {code ? (
              <Pressable
                onPress={() => onToggleBookmark(code)}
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
            ) : null}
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

        <ScrollView
          key={`${depth}-${entity.id}`}
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          scrollEventThrottle={100}
          onScroll={({ nativeEvent }) => {
            const { y } = nativeEvent.contentOffset;
            if (y < pendingScroll.current - 1) return;
            pendingScroll.current = 0;
            if (visits.current[depth]) visits.current[depth].scroll = y;
          }}
          onScrollBeginDrag={() => {
            pendingScroll.current = 0;
          }}
          onContentSizeChange={() => {
            // El contenido se completa de a poco: se reintenta hasta llegar a donde estaba.
            if (pendingScroll.current > 0) {
              scrollRef.current?.scrollTo({ y: pendingScroll.current, animated: false });
            }
          }}
        >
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
                    Capítulo {entity.chapter} · {CHAPTER_STYLES[entity.chapter]?.shortTitle ?? 'CIE-11'}
                  </Text>
                </View>

                <View style={styles.badgeRow}>
                  {heading ? (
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
                        {heading}
                      </Text>
                    </View>
                  ) : null}
                  <View style={[styles.metaBadge, { backgroundColor: palette.surfaceMuted }]}>
                    <Text
                      style={[styles.metaBadgeText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      {KIND_LABELS[entity.kind]}
                    </Text>
                  </View>
                  <View style={[styles.metaBadge, { backgroundColor: palette.surfaceMuted }]}>
                    <Text
                      style={[styles.metaBadgeText, { color: palette.textSecondary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      CIE-11 2026-01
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
                      Copiado al portapapeles
                    </Text>
                  </View>
                )}

                {entity.parent ? (
                  <Pressable
                    onPress={() => entity.parent && onOpenEntity(entity.parent.id)}
                    accessibilityRole="link"
                    style={({ pressed }) => [
                      styles.parentLink,
                      {
                        backgroundColor: pressed ? colors.soft : palette.surfaceMuted,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Ionicons name="return-up-back-outline" size={18} color={colors.accent} />
                    <Text
                      style={[styles.parentLinkText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {[entity.parent.code, entity.parent.title].filter(Boolean).join(' · ')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {/* Definición oficial */}
            {entity.definition || entity.longDefinition ? (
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
                {entity.definition ? (
                  <Text
                    style={[styles.bodyText, { color: palette.textSecondary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {entity.definition}
                  </Text>
                ) : null}
                {entity.longDefinition ? (
                  <Text
                    style={[styles.bodyText, { color: palette.textSecondary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {entity.longDefinition}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {/* Nota de codificación OMS (color ámbar reservado) */}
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

            {/* Postcoordinación oficial multinivel SQLite */}
            {code && finalCode && entity.axes.length > 0 ? (
              <Postcoordination
                axes={entity.axes}
                selected={selected}
                finalCode={finalCode}
                familyColors={colors}
                palette={palette}
                onOpenAxis={setOpenAxis}
                onClear={() => changeSelected([])}
              />
            ) : null}

            {/* Entidades hijas */}
            {children.length > 0 && (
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
                  Contiene ({children.length})
                </Text>
                {children.map((child) => (
                  <Pressable
                    key={child.id}
                    onPress={() => onOpenEntity(child.id)}
                    accessibilityRole="link"
                    style={({ pressed }) => [
                      styles.childRow,
                      {
                        borderTopColor: palette.border,
                        backgroundColor: pressed ? palette.surfaceMuted : 'transparent',
                      },
                    ]}
                  >
                    {child.code ? (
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
                    ) : null}
                    <Text
                      style={[styles.childTitle, { color: palette.textPrimary }]}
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
                  Incluye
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

            {renderReferences('Excluye', entity.exclusions, 'danger')}
            {renderReferences('Se codifica en otra parte', entity.elsewhere, 'neutral')}

            {/* Términos del índice */}
            {entity.indexTerms.length > 0 && (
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
                  Términos del índice
                </Text>
                <View style={styles.chipWrap}>
                  {indexTerms.map((syn, idx) => (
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
                {entity.indexTerms.length > indexTerms.length ? (
                  <Pressable
                    onPress={() => setShowAllTerms(true)}
                    style={styles.moreTermsBtn}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[styles.parentLinkText, { color: colors.accent }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Ver los {entity.indexTerms.length} términos
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}

            {/* Fuente y licencia oficial OMS */}
            <View style={styles.footerMeta}>
              <Text
                style={[styles.footerMetaText, { color: palette.textMuted }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                Fuente: CIE-11, OMS, versión 2026-01 (CC BY-ND 3.0 IGO). {entity.uri}
              </Text>
            </View>
          </View>
        </ScrollView>

        {openAxis ? (
          <AxisPicker
            axis={openAxis}
            selectedIds={selected
              .filter((item) => item.axis === openAxis.axis)
              .map((item) => item.id)}
            familyColors={colors}
            palette={palette}
            onToggle={(option) => changeSelected(toggleValue(selected, openAxis, option))}
            onClose={() => setOpenAxis(null)}
          />
        ) : null}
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
    paddingVertical: SPACING.xs,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  parentLinkText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
    flexShrink: 1,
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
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
  exclusionRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  exclusionLabel: {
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
  synonymTag: {
    maxWidth: '100%',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADII.sm,
  },
  synonymText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
  },
  moreTermsBtn: {
    minHeight: TOUCH_TARGET_MIN,
    alignSelf: 'flex-start',
    justifyContent: 'center',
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
