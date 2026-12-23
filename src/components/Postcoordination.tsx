import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAxisLabel } from '../data/axisLabels';
import {
  AppPalette,
  FamilyPaletteSlice,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { PostcoordinationAxis, SelectedValue } from '../types/icd11';

interface PostcoordinationProps {
  axes: PostcoordinationAxis[];
  selected: SelectedValue[];
  finalCode: string;
  familyColors: FamilyPaletteSlice;
  palette: AppPalette;
  onOpenAxis: (axis: PostcoordinationAxis) => void;
  onClear: () => void;
}

export const Postcoordination: React.FC<PostcoordinationProps> = ({
  axes,
  selected,
  finalCode,
  familyColors,
  palette,
  onOpenAxis,
  onClear,
}) => (
  <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
    <View style={styles.header}>
      <Text
        style={[styles.title, { color: palette.textPrimary }]}
        maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
      >
        Postcoordinación CIE-11 (Clúster)
      </Text>
      {selected.length > 0 ? (
        <Pressable
          onPress={onClear}
          style={styles.clearBtn}
          accessibilityRole="button"
          accessibilityLabel="Limpiar valores de postcoordinación"
        >
          <Text
            style={[styles.clear, { color: familyColors.accent }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
          >
            Limpiar
          </Text>
        </Pressable>
      ) : null}
    </View>

    <View
      style={[
        styles.previewBox,
        { backgroundColor: familyColors.soft, borderColor: familyColors.border },
      ]}
    >
      <Text
        style={[styles.previewLabel, { color: palette.textSecondary }]}
        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
      >
        Código resultante:
      </Text>
      <Text
        style={[styles.previewCode, { color: familyColors.accent }]}
        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
      >
        {finalCode}
      </Text>
    </View>

    {axes.map((axis) => {
      const values = selected.filter((item) => item.axis === axis.axis);
      return (
        <Pressable
          key={axis.axis}
          onPress={() => onOpenAxis(axis)}
          accessibilityRole="button"
          accessibilityLabel={`${getAxisLabel(axis.axis)}${axis.required ? ', obligatorio' : ''}`}
          style={({ pressed }) => [
            styles.row,
            {
              borderTopColor: palette.border,
              backgroundColor: pressed ? palette.surfaceMuted : 'transparent',
            },
          ]}
        >
          <View style={styles.body}>
            <Text
              style={[styles.label, { color: palette.textPrimary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {getAxisLabel(axis.axis)}
              {axis.required ? ' (obligatorio)' : ''}
            </Text>
            {values.map((value) => (
              <View key={value.id} style={styles.selectedRow}>
                <Text
                  style={[styles.valueCode, { color: familyColors.accent }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                >
                  {value.code}
                </Text>
                <Text
                  style={[styles.valueTitle, { color: palette.textSecondary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {value.title}
                </Text>
              </View>
            ))}
          </View>
          <Ionicons name="chevron-forward" size={19} color={palette.textMuted} />
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    flex: 1,
  },
  clearBtn: {
    minHeight: TOUCH_TARGET_MIN,
    minWidth: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clear: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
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
    marginBottom: SPACING.xs,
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
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.xs,
    gap: SPACING.sm,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  valueCode: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  valueTitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    flexShrink: 1,
  },
});
