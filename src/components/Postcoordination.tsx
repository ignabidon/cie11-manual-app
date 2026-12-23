import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAxisLabel } from '../data/axisLabels';
import { AppPalette } from '../theme/colors';
import { PostcoordinationAxis, SelectedValue } from '../types/icd11';

interface PostcoordinationProps {
  axes: PostcoordinationAxis[];
  selected: SelectedValue[];
  palette: AppPalette;
  onOpenAxis: (axis: PostcoordinationAxis) => void;
  onClear: () => void;
}

export const Postcoordination: React.FC<PostcoordinationProps> = ({
  axes,
  selected,
  palette,
  onOpenAxis,
  onClear,
}) => (
  <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
    <View style={styles.header}>
      <Text style={[styles.title, { color: palette.textPrimary }]}>Agregar detalles al código</Text>
      {selected.length > 0 ? (
        <Pressable onPress={onClear} accessibilityRole="button">
          <Text style={[styles.clear, { color: palette.primary }]}>Limpiar</Text>
        </Pressable>
      ) : null}
    </View>
    {axes.map((axis) => {
      const values = selected.filter((item) => item.axis === axis.axis);
      return (
        <Pressable
          key={axis.axis}
          onPress={() => onOpenAxis(axis)}
          accessibilityRole="button"
          style={[styles.row, { borderTopColor: palette.border }]}
        >
          <View style={styles.body}>
            <Text style={[styles.label, { color: palette.textPrimary }]}>
              {getAxisLabel(axis.axis)}
              {axis.required ? ' (obligatorio)' : ''}
            </Text>
            {values.map((value) => (
              <Text key={value.id} style={[styles.value, { color: palette.primary }]}>
                {value.title} ({value.code})
              </Text>
            ))}
          </View>
          <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  clear: {
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingVertical: 12,
    gap: 10,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
  },
});
