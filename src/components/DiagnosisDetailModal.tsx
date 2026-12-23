import React, { useEffect, useState } from 'react';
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
import { AppPalette } from '../theme/colors';
import {
  Entity,
  EntityKind,
  EntityReference,
  EntitySummary,
  PostcoordinationAxis,
  SelectedValue,
} from '../types/icd11';
import { AxisPicker } from './AxisPicker';
import { Postcoordination } from './Postcoordination';

interface DiagnosisDetailModalProps {
  entity: Entity | null;
  isBookmarked: boolean;
  palette: AppPalette;
  onClose: () => void;
  onToggleBookmark: (code: string) => void;
  onOpenEntity: (id: number) => void;
}

const KIND_LABELS: Record<EntityKind, string> = {
  chapter: 'Capítulo',
  block: 'Bloque',
  window: 'Agrupación',
  category: 'Categoría',
};

const MAX_INDEX_TERMS = 30;

export const DiagnosisDetailModal: React.FC<DiagnosisDetailModalProps> = ({
  entity,
  isBookmarked,
  palette,
  onClose,
  onToggleBookmark,
  onOpenEntity,
}) => {
  const db = useSQLiteContext();
  const [selected, setSelected] = useState<SelectedValue[]>([]);
  const [openAxis, setOpenAxis] = useState<PostcoordinationAxis | null>(null);
  const [children, setChildren] = useState<EntitySummary[]>([]);
  const [showAllTerms, setShowAllTerms] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const entityId = entity?.id;

  useEffect(() => {
    setSelected([]);
    setOpenAxis(null);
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
  }, [db, entityId]);

  if (!entity) return null;

  const code = entity.kind === 'category' ? entity.code : null;
  const finalCode = code ? formatCluster(code, selected) : null;
  const heading = finalCode ?? entity.codeRange;
  const indexTerms = showAllTerms ? entity.indexTerms : entity.indexTerms.slice(0, MAX_INDEX_TERMS);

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

  const renderReferences = (title: string, items: EntityReference[]) =>
    items.length > 0 ? (
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{title}</Text>
        {items.map((item, idx) => (
          <Pressable
            key={`${item.label}-${idx}`}
            disabled={item.id === null}
            onPress={() => item.id !== null && onOpenEntity(item.id)}
            accessibilityRole={item.id !== null ? 'link' : undefined}
            style={[styles.childRow, { borderTopColor: palette.border }]}
          >
            <Text style={[styles.childTitle, { color: palette.textPrimary }]}>{item.label}</Text>
            {item.id !== null ? (
              <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
            ) : null}
          </Pressable>
        ))}
      </View>
    ) : null;

  return (
    <Modal
      visible={Boolean(entity)}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => (openAxis ? setOpenAxis(null) : onClose())}
    >
      <View style={[styles.container, { backgroundColor: palette.background }]}>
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
            <Ionicons name="chevron-down" size={24} color={palette.textPrimary} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.headerSubtitle, { color: palette.textMuted }]} numberOfLines={1}>
              Cap. {entity.chapter} · {CHAPTER_STYLES[entity.chapter]?.shortTitle}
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
                  color={isBookmarked ? palette.primary : palette.textPrimary}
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

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Cabecera del código y título */}
          <View
            style={[
              styles.heroCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.badgeRow}>
              {heading ? (
                <View style={[styles.codePill, { backgroundColor: palette.codeBg }]}>
                  <Text style={[styles.codePillText, { color: palette.codeText }]}>{heading}</Text>
                </View>
              ) : null}
              <View style={[styles.levelBadge, { backgroundColor: palette.primarySoft }]}>
                <Text style={[styles.levelBadgeText, { color: palette.primary }]}>
                  {KIND_LABELS[entity.kind]}
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: palette.textPrimary }]}>{entity.title}</Text>

            {copiedNotice && (
              <Text style={[styles.copiedBanner, { color: palette.accentTeal }]}>
                Copiado al portapapeles
              </Text>
            )}

            {entity.parent ? (
              <Pressable
                onPress={() => entity.parent && onOpenEntity(entity.parent.id)}
                accessibilityRole="link"
                style={[styles.parentLink, { backgroundColor: palette.surfaceMuted }]}
              >
                <Ionicons name="return-up-back-outline" size={16} color={palette.primary} />
                <Text style={[styles.parentLinkText, { color: palette.primary }]}>
                  {[entity.parent.code, entity.parent.title].filter(Boolean).join(' · ')}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Definición */}
          {entity.definition || entity.longDefinition ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Definición</Text>
              {entity.definition ? (
                <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
                  {entity.definition}
                </Text>
              ) : null}
              {entity.longDefinition ? (
                <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
                  {entity.longDefinition}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Nota de codificación */}
          {entity.codingNote ? (
            <View
              style={[
                styles.noteCard,
                { backgroundColor: palette.warningBg, borderColor: palette.border },
              ]}
            >
              <View style={styles.noteHeader}>
                <Ionicons name="information-circle" size={18} color={palette.warningText} />
                <Text style={[styles.noteTitle, { color: palette.warningText }]}>
                  Nota de codificación
                </Text>
              </View>
              <Text style={[styles.noteBody, { color: palette.warningText }]}>
                {entity.codingNote}
              </Text>
            </View>
          ) : null}

          {code && entity.axes.length > 0 ? (
            <Postcoordination
              axes={entity.axes}
              selected={selected}
              palette={palette}
              onOpenAxis={setOpenAxis}
              onClear={() => setSelected([])}
            />
          ) : null}

          {/* Subcategorías o entidades hijas */}
          {children.length > 0 && (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Contiene ({children.length})
              </Text>
              {children.map((child) => (
                <Pressable
                  key={child.id}
                  onPress={() => onOpenEntity(child.id)}
                  accessibilityRole="link"
                  style={[styles.childRow, { borderTopColor: palette.border }]}
                >
                  {child.code ? (
                    <View style={[styles.miniCode, { backgroundColor: palette.primarySoft }]}>
                      <Text style={[styles.miniCodeText, { color: palette.primary }]}>
                        {child.code}
                      </Text>
                    </View>
                  ) : null}
                  <Text style={[styles.childTitle, { color: palette.textPrimary }]}>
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
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Incluye
              </Text>
              {entity.inclusions.map((inc, idx) => (
                <View key={`${inc}-${idx}`} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle-outline" size={17} color={palette.accentTeal} />
                  <Text style={[styles.bulletText, { color: palette.textSecondary }]}>{inc}</Text>
                </View>
              ))}
            </View>
          )}

          {renderReferences('Excluye', entity.exclusions)}
          {renderReferences('Se codifica en otra parte', entity.elsewhere)}

          {/* Sinónimos e índice */}
          {entity.indexTerms.length > 0 && (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Términos del índice
              </Text>
              <View style={styles.chipWrap}>
                {indexTerms.map((syn, idx) => (
                  <View
                    key={`${syn}-${idx}`}
                    style={[styles.synonymTag, { backgroundColor: palette.surfaceMuted }]}
                  >
                    <Text style={[styles.synonymText, { color: palette.textSecondary }]}>
                      {syn}
                    </Text>
                  </View>
                ))}
              </View>
              {entity.indexTerms.length > indexTerms.length ? (
                <Pressable onPress={() => setShowAllTerms(true)} accessibilityRole="button">
                  <Text style={[styles.parentLinkText, { color: palette.primary }]}>
                    Ver los {entity.indexTerms.length} términos
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}

          {/* Metadatos OMS Foundation */}
          <View style={styles.footerMeta}>
            <Text style={[styles.footerMetaText, { color: palette.textMuted }]}>
              Fuente: CIE-11, OMS, versión 2026-01 (CC BY-ND 3.0 IGO). {entity.uri}
            </Text>
          </View>
        </ScrollView>

        {openAxis ? (
          <AxisPicker
            axis={openAxis}
            selectedIds={selected
              .filter((item) => item.axis === openAxis.axis)
              .map((item) => item.id)}
            palette={palette}
            onToggle={(option) => setSelected((prev) => toggleValue(prev, openAxis, option))}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: 8,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  heroCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  codePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
  },
  codePillText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  levelBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 28,
  },
  copiedBanner: {
    fontSize: 13,
    fontWeight: '700',
  },
  parentLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  parentLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
  },
  noteCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  noteBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  miniCode: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  miniCodeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  childTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  synonymTag: {
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  synonymText: {
    fontSize: 13,
    fontWeight: '500',
  },
  footerMeta: {
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  footerMetaText: {
    fontSize: 12,
  },
});
