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
import {
  formatClusterCode,
  getChapterByNumber,
  getChildEntities,
  getPostcoordinationOptionsForEntity,
} from '../services/hybridRepository';
import { AppPalette } from '../theme/colors';
import { ICD11Entity, PostcoordinationOption } from '../types/icd11';

interface DiagnosisDetailModalProps {
  entity: ICD11Entity | null;
  isBookmarked: boolean;
  palette: AppPalette;
  /** Aviso cuando no se pudo abrir un código enlazado */
  notice?: string | null;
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
  notice,
  onClose,
  onToggleBookmark,
  onNavigateToCode,
}) => {
  const [selectedExtensions, setSelectedExtensions] = useState<PostcoordinationOption[]>([]);
  const [copiedNotice, setCopiedNotice] = useState(false);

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

  const isOfficial = entity.source === 'who-api';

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
      // Reemplaza otra opción del mismo eje (ej. Leve -> Grave)
      const withoutSameAxis = prev.filter((item) => item.axis !== option.axis);
      return [...withoutSameAxis, option];
    });
  };

  const handleShareOrCopy = async () => {
    const summary = `${finalCode} — ${entity.title}\nCapítulo ${entity.chapterNumber}: ${chapter?.title ?? ''}\n${isOfficial ? 'Definición de la OMS' : 'Resumen no oficial, sin validar'}: ${entity.definition}`;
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
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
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
                color={isBookmarked ? palette.primary : palette.textPrimary}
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

        {notice ? (
          <Text
            accessibilityRole="alert"
            style={[
              styles.noticeBanner,
              { backgroundColor: palette.warningBg, color: palette.warningText },
            ]}
          >
            {notice}
          </Text>
        ) : null}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Cabecera del código y título */}
          <View
            style={[
              styles.heroCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.badgeRow}>
              <View style={[styles.codePill, { backgroundColor: palette.codeBg }]}>
                <Text style={[styles.codePillText, { color: palette.codeText }]}>{finalCode}</Text>
              </View>
              <View style={[styles.levelBadge, { backgroundColor: palette.primarySoft }]}>
                <Text style={[styles.levelBadgeText, { color: palette.primary }]}>
                  {entity.level === 'block'
                    ? 'Bloque jerárquico'
                    : entity.level === 'subcategory'
                      ? 'Subcategoría'
                      : entity.level === 'extension'
                        ? 'Extensión Cap. X'
                        : 'Categoría clínica'}
                </Text>
              </View>
              <View style={[styles.sourceBadge, { backgroundColor: palette.surfaceMuted }]}>
                <Text style={[styles.sourceBadgeText, { color: palette.textSecondary }]}>
                  {entity.source === 'who-api' ? 'OMS API' : 'Offline ES'}
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: palette.textPrimary }]}>{entity.title}</Text>

            {copiedNotice && (
              <Text style={[styles.copiedBanner, { color: palette.accentTeal }]}>
                Código copiado al portapapeles: {finalCode}
              </Text>
            )}

            {entity.parentCode && (
              <Pressable
                onPress={() => onNavigateToCode(entity.parentCode!)}
                style={[styles.parentLink, { backgroundColor: palette.surfaceMuted }]}
              >
                <Ionicons name="return-up-back-outline" size={16} color={palette.primary} />
                <Text style={[styles.parentLinkText, { color: palette.primary }]}>
                  Nivel superior: {entity.parentCode}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Definición clínica */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {isOfficial ? 'Definición de la OMS' : 'Resumen (no oficial)'}
            </Text>
            <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
              {entity.definition}
            </Text>
          </View>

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
                  {isOfficial ? 'Nota de codificación de la OMS' : 'Nota de codificación (no oficial)'}
                </Text>
              </View>
              <Text style={[styles.noteBody, { color: palette.warningText }]}>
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
                <Text style={[styles.sectionTitle, { color: palette.textPrimary, marginBottom: 2 }]}>
                  Postcoordinación CIE-11 (Clúster)
                </Text>
                {selectedExtensions.length > 0 && (
                  <Pressable onPress={() => setSelectedExtensions([])}>
                    <Text style={{ color: palette.primary, fontSize: 13, fontWeight: '600' }}>
                      Limpiar
                    </Text>
                  </Pressable>
                )}
              </View>
              <Text style={[styles.helperText, { color: palette.textMuted }]}>
                Seleccione calificadores del Capítulo X para construir el código compuesto con «&»:
              </Text>

              {axisEntries.map(([axis, options]) => (
                <View key={axis} style={styles.axisGroup}>
                  <Text style={[styles.axisLabel, { color: palette.textSecondary }]}>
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
                              backgroundColor: active ? palette.primary : palette.surfaceMuted,
                              borderColor: active ? palette.primary : palette.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: active ? palette.primaryOn : palette.textPrimary,
                              fontSize: 13,
                              fontWeight: '600',
                            }}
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
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Categorías contenidas ({childEntities.length})
              </Text>
              {childEntities.map((child) => (
                <Pressable
                  key={child.code}
                  onPress={() => onNavigateToCode(child.code)}
                  style={[styles.childRow, { borderTopColor: palette.border }]}
                >
                  <View style={[styles.miniCode, { backgroundColor: palette.primarySoft }]}>
                    <Text style={[styles.miniCodeText, { color: palette.primary }]}>
                      {child.code}
                    </Text>
                  </View>
                  <Text
                    style={[styles.childTitle, { color: palette.textPrimary }]}
                    numberOfLines={2}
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
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Incluye / Términos comprendidos
              </Text>
              {entity.inclusions.map((inc, idx) => (
                <View key={`${inc}-${idx}`} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle-outline" size={17} color={palette.accentTeal} />
                  <Text style={[styles.bulletText, { color: palette.textSecondary }]}>{inc}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Exclusiones con navegación cruzada */}
          {entity.exclusions.length > 0 && (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Excluye (diagnóstico diferencial CIE-11)
              </Text>
              {entity.exclusions.map((exc, idx) => (
                <Pressable
                  key={`${exc.targetCode}-${idx}`}
                  disabled={!exc.targetCode}
                  onPress={() => exc.targetCode && onNavigateToCode(exc.targetCode)}
                  style={[styles.exclusionRow, { backgroundColor: palette.dangerBg }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exclusionLabel, { color: palette.dangerText }]}>
                      {exc.label}
                    </Text>
                    {exc.targetCode ? (
                      <Text style={[styles.exclusionTarget, { color: palette.dangerText }]}>
                        Ir al código {exc.targetCode}
                      </Text>
                    ) : null}
                  </View>
                  {exc.targetCode ? (
                    <Ionicons name="open-outline" size={18} color={palette.dangerText} />
                  ) : null}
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
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Sinónimos y términos del índice
              </Text>
              <View style={styles.chipWrap}>
                {entity.synonyms.map((syn, idx) => (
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
            </View>
          )}

          {/* Metadatos OMS Foundation */}
          <View style={styles.footerMeta}>
            <Text style={[styles.footerMetaText, { color: palette.textMuted }]}>
              {isOfficial
                ? `Fuente: CIE-11, Organización Mundial de la Salud (CC BY-ND 3.0 IGO). ${entity.foundationUri}`
                : 'Entrada de muestra redactada para el prototipo; no es contenido oficial de la OMS.'}
            </Text>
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
  noticeBanner: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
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
  sourceBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sourceBadgeText: {
    fontSize: 12,
    fontWeight: '600',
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
  clusterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  helperText: {
    fontSize: 13,
    lineHeight: 18,
  },
  axisGroup: {
    marginTop: 6,
    gap: 6,
  },
  axisLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  extChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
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
  exclusionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  exclusionLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  exclusionTarget: {
    fontSize: 12,
    marginTop: 2,
  },
  synonymTag: {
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
