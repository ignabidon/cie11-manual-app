import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPalette } from '../theme/colors';
import { EntitySummary } from '../types/icd11';

interface EntityRowProps {
  entity: EntitySummary;
  palette: AppPalette;
  subtitle?: string;
  onPress: () => void;
  trailing?: React.ReactNode;
}

export const EntityRow: React.FC<EntityRowProps> = ({
  entity,
  palette,
  subtitle,
  onPress,
  trailing,
}) => {
  const label = entity.code ?? entity.codeRange;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.row, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <View style={styles.body}>
        {label ? (
          <View
            style={[
              styles.codePill,
              { backgroundColor: entity.code ? palette.codeBg : palette.primarySoft },
            ]}
          >
            <Text
              style={[styles.codeText, { color: entity.code ? palette.codeText : palette.primary }]}
            >
              {label}
            </Text>
          </View>
        ) : null}
        <Text style={[styles.title, { color: palette.textPrimary }]}>{entity.title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing ?? <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  codePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  codeText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
});
