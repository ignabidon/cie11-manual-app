import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { BookmarksBanner, EmptyStateArtwork } from '../components/art/AtelierArtworks';
import { FamilyShapeMark } from '../components/art/FamilyShapeMark';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getByCodes } from '../services/catalog';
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
import { EntitySummary, RecentConsultation } from '../types/icd11';

interface BookmarksScreenProps {
  palette: AppPalette;
  bookmarkCodes: string[];
  recentConsultations: RecentConsultation[];
  onClearRecent: () => void;
  onOpenCode: (code: string) => void;
  onToggleBookmark: (code: string) => void;
}

export const BookmarksScreen: React.FC<BookmarksScreenProps> = ({
  palette,
  bookmarkCodes,
  recentConsultations,
  onClearRecent,
  onOpenCode,
  onToggleBookmark,
}) => {
  const db = useSQLiteContext();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [saved, setSaved] = useState<Record<string, EntitySummary>>({});

  useEffect(() => {
    let active = true;
    getByCodes(db, bookmarkCodes).then((entities) => {
      if (active) {
        setSaved(
          Object.fromEntries(
            entities.filter((item) => item.code).map((item) => [item.code!, item])
          )
        );
      }
    });
    return () => {
      active = false;
    };
  }, [db, bookmarkCodes]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.inner}>
        <BookmarksBanner palette={palette} height={88} />
        <View style={styles.bodyPad}>
          <Text
            style={[styles.pageTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Guardados e historial
          </Text>

        {/* Diagnósticos guardados */}
        <View style={styles.sectionHeader}>
          <Ionicons name="bookmark" size={18} color={palette.primary} />
          <Text
            style={[styles.sectionTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Diagnósticos frecuentes ({bookmarkCodes.length})
          </Text>
        </View>

        {bookmarkCodes.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <EmptyStateArtwork palette={palette} variant="bookmarks" />
            <Text
              style={[styles.emptyTitle, { color: palette.textPrimary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Aún no has guardado códigos
            </Text>
            <Text
              style={[styles.emptyText, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Toca el marcador en cualquier diagnóstico para tenerlo disponible al instante en consulta o guardia.
            </Text>
          </View>
        ) : (
          bookmarkCodes.map((code) => {
            const entity = saved[code];
            const chapterNum = entity?.chapter ?? '01';
            const { family, colors } = getChapterFamilyColors(chapterNum, palette.mode);

            return (
              <Pressable
                key={code}
                onPress={() => onOpenCode(code)}
                style={({ pressed }) => [
                  styles.rowCard,
                  {
                    backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
                    borderColor: palette.border,
                    borderLeftColor: colors.accent,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Abrir código guardado ${code}, ${entity?.title ?? ''}`}
              >
                <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
                <View
                  style={[
                    styles.codePill,
                    { backgroundColor: colors.soft, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[styles.codeText, { color: colors.accent }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    {code}
                  </Text>
                </View>
                <View style={styles.rowTextWrap}>
                  <Text
                    style={[styles.rowTitle, { color: palette.textPrimary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {entity?.title ?? `Código guardado ${code}`}
                  </Text>
                  {entity && (
                    <Text
                      style={[styles.rowSubtitle, { color: palette.textMuted }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                    >
                      Cap. {entity.chapter} · {CHAPTER_STYLES[entity.chapter]?.shortTitle ?? 'CIE-11'}
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => onToggleBookmark(code)}
                  style={styles.removeBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${code} de favoritos`}
                >
                  <Ionicons name="trash-outline" size={20} color={palette.textMuted} />
                </Pressable>
              </Pressable>
            );
          })
        )}

        {/* Historial reciente */}
        <View style={[styles.sectionHeader, { marginTop: SPACING.md }]}>
          <Ionicons name="time-outline" size={19} color={palette.accentTeal} />
          <Text
            style={[styles.sectionTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Consultas recientes ({recentConsultations.length})
          </Text>
        </View>

        {recentConsultations.length > 0 && (
          <View style={styles.clearRow}>
            {confirmingClear && (
              <Text
                style={[styles.clearQuestion, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                ¿Borrar todo el historial?
              </Text>
            )}
            {confirmingClear && (
              <Pressable
                onPress={() => setConfirmingClear(false)}
                style={[styles.clearBtn, { borderColor: palette.borderStrong }]}
                accessibilityRole="button"
                accessibilityLabel="Cancelar y conservar el historial"
              >
                <Text
                  style={[styles.clearBtnText, { color: palette.textPrimary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                >
                  Cancelar
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                if (confirmingClear) onClearRecent();
                setConfirmingClear(!confirmingClear);
              }}
              style={[
                styles.clearBtn,
                confirmingClear
                  ? { backgroundColor: palette.dangerBg, borderColor: palette.dangerBorder }
                  : { borderColor: palette.borderStrong },
              ]}
              accessibilityRole="button"
              accessibilityLabel={confirmingClear ? 'Confirmar y borrar el historial' : 'Borrar historial'}
            >
              <Text
                style={[
                  styles.clearBtnText,
                  { color: confirmingClear ? palette.dangerText : palette.primary },
                ]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                {confirmingClear ? 'Borrar' : 'Borrar historial'}
              </Text>
            </Pressable>
          </View>
        )}

        {recentConsultations.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <EmptyStateArtwork palette={palette} variant="recent" />
            <Text
              style={[styles.emptyTitle, { color: palette.textPrimary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Sin consultas recientes
            </Text>
            <Text
              style={[styles.emptyText, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Los diagnósticos y categorías que abras durante tu sesión aparecerán aquí automáticamente.
            </Text>
          </View>
        ) : (
          recentConsultations.map((item) => {
            const { family, colors } = getChapterFamilyColors(
              item.chapterNumber,
              palette.mode
            );
            return (
              <Pressable
                key={`${item.code}-${item.timestamp}`}
                onPress={() => onOpenCode(item.code)}
                style={({ pressed }) => [
                  styles.rowCard,
                  {
                    backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
                    borderColor: palette.border,
                    borderLeftColor: colors.accent,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Abrir consulta reciente ${item.code}, ${item.title}`}
              >
                <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
                <View
                  style={[
                    styles.codePill,
                    { backgroundColor: colors.soft, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[styles.codeText, { color: colors.accent }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    {item.code}
                  </Text>
                </View>
                <View style={styles.rowTextWrap}>
                  <Text
                    style={[styles.rowTitle, { color: palette.textPrimary }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.rowSubtitle, { color: palette.textMuted }]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                  >
                    Cap. {item.chapterNumber} · {CHAPTER_STYLES[item.chapterNumber]?.shortTitle ?? 'CIE-11'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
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
  scrollContent: {
    paddingBottom: SPACING.xxxl,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
  },
  bodyPad: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  pageTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 34,
    marginBottom: SPACING.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 2,
  },
  sectionTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
  },
  clearRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  clearQuestion: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
  },
  clearBtn: {
    minHeight: TOUCH_TARGET_MIN,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  clearBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  emptyBox: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emptyTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  rowCard: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  codePill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 19,
  },
  rowSubtitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
  },
  removeBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
});
