import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppPalette,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getChapterFamilyColors,
  RADII,
  SPACING,
} from '../theme';
import { EntitySummary } from '../types/icd11';
import { FamilyShapeMark } from './art/FamilyShapeMark';

interface EntityRowProps {
  entity: EntitySummary;
  palette: AppPalette;
  subtitle?: string;
  highlightQuery?: string;
  onPress: () => void;
  trailing?: React.ReactNode;
}

function renderHighlightedTitle(
  title: string,
  query: string | undefined,
  highlightBg: string
): React.ReactNode {
  const cleanQuery = query?.trim();
  if (!cleanQuery) return title;

  const strip = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const normTitle = strip(title);
  const normQuery = strip(cleanQuery);
  const idx = normTitle.indexOf(normQuery);
  if (idx === -1) return title;

  return (
    <>
      {title.slice(0, idx)}
      <Text style={{ backgroundColor: highlightBg, borderRadius: 4 }}>
        {title.slice(idx, idx + cleanQuery.length)}
      </Text>
      {title.slice(idx + cleanQuery.length)}
    </>
  );
}

export const EntityRow: React.FC<EntityRowProps> = ({
  entity,
  palette,
  subtitle,
  highlightQuery,
  onPress,
  trailing,
}) => {
  const label = entity.code ?? entity.codeRange;
  const { family, colors } = getChapterFamilyColors(entity.chapter, palette.mode);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label ? `${label}, ` : ''}${entity.title}, capítulo ${entity.chapter}, familia ${family.name}`}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? palette.surfaceMuted : palette.surface,
          borderColor: palette.border,
          borderLeftColor: colors.accent,
        },
      ]}
    >
      <View style={styles.body}>
        <View style={styles.topRow}>
          <FamilyShapeMark shape={family.shape} color={colors.accent} size={13} />
          {label ? (
            <View
              style={[
                styles.codePill,
                {
                  backgroundColor: colors.soft,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[styles.codeText, { color: colors.accent }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                {label}
              </Text>
            </View>
          ) : null}
          {subtitle ? (
            <Text
              style={[styles.subtitle, { color: palette.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <Text
          style={[styles.title, { color: palette.textPrimary }]}
          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
        >
          {renderHighlightedTitle(entity.title, highlightQuery, colors.soft)}
        </Text>
      </View>

      {trailing ?? <Ionicons name="chevron-forward" size={19} color={palette.textMuted} />}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  body: {
    flex: 1,
    gap: SPACING.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  codePill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  title: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 21,
  },
  subtitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    flex: 1,
  },
});
