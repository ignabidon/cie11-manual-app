import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { getAxisLabel } from '../data/axisLabels';
import { getByIds, getChildren, searchAxisValues } from '../services/catalog';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FamilyPaletteSlice,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { AxisOption, PostcoordinationAxis } from '../types/icd11';

interface AxisPickerProps {
  axis: PostcoordinationAxis;
  selectedIds: number[];
  familyColors: FamilyPaletteSlice;
  palette: AppPalette;
  onToggle: (option: AxisOption) => void;
  onClose: () => void;
}

export const AxisPicker: React.FC<AxisPickerProps> = ({
  axis,
  selectedIds,
  familyColors,
  palette,
  onToggle,
  onClose,
}) => {
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [path, setPath] = useState<AxisOption[]>([]);
  const [options, setOptions] = useState<AxisOption[]>([]);
  const current = path[path.length - 1];
  const currentId = current?.id;
  const searching = query.trim().length > 0;

  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      async () => {
        const next = searching
          ? await searchAxisValues(db, axis, query)
          : currentId === undefined
            ? await getByIds(db, axis.values)
            : await getChildren(db, currentId);
        if (active) setOptions(next);
      },
      searching ? 150 : 0
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [db, axis, query, searching, currentId]);

  const goBack = () => (path.length > 0 ? setPath((prev) => prev.slice(0, -1)) : onClose());

  return (
    <View style={[StyleSheet.absoluteFill, styles.outer, { backgroundColor: palette.background }]}>
      <View style={styles.innerColumn}>
        <View
          style={[
            styles.header,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <View style={styles.titleRow}>
            <Pressable
              onPress={goBack}
              style={styles.navBtn}
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <Ionicons name="arrow-back" size={22} color={familyColors.accent} />
            </Pressable>
            <Text
              style={[styles.title, { color: palette.textPrimary }]}
              numberOfLines={2}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {current?.title ?? getAxisLabel(axis.axis)}
            </Text>
            <Pressable
              onPress={onClose}
              style={styles.doneBtn}
              accessibilityRole="button"
              accessibilityLabel="Listo"
            >
              <Text
                style={[styles.done, { color: familyColors.accent }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
              >
                Listo
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.inputWrap,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.borderStrong },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={palette.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar un valor o código..."
              placeholderTextColor={palette.textMuted}
              autoCorrect={false}
              style={[styles.input, { color: palette.textPrimary }]}
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery('')}
                style={styles.navBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar filtro"
              >
                <Ionicons name="close-circle" size={20} color={palette.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        <FlatList
          data={options}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            searching ? (
              <Text
                style={[styles.empty, { color: palette.textMuted }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Sin coincidencias para «{query}».
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => {
            const selected = selectedIds.includes(item.id);
            const openChildren = () => {
              setQuery('');
              setPath((prev) => [...prev, item]);
            };
            return (
              <View
                style={[
                  styles.row,
                  {
                    backgroundColor: selected ? familyColors.soft : palette.surface,
                    borderColor: selected ? familyColors.accent : palette.border,
                  },
                ]}
              >
                <Pressable
                  style={styles.option}
                  onPress={() => (item.code ? onToggle(item) : openChildren())}
                  accessibilityRole={item.code ? 'checkbox' : 'button'}
                  accessibilityState={item.code ? { checked: selected } : undefined}
                >
                  {item.code ? (
                    <Ionicons
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={selected ? familyColors.accent : palette.textMuted}
                    />
                  ) : (
                    <Ionicons name="folder-open-outline" size={20} color={familyColors.accent} />
                  )}
                  <View style={styles.optionTextWrap}>
                    <Text
                      style={[styles.optionText, { color: palette.textPrimary }]}
                      maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                    >
                      {item.title}
                    </Text>
                    {item.code ? (
                      <Text
                        style={[styles.optionCode, { color: familyColors.accent }]}
                        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
                      >
                        {item.code}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                {item.hasChildren ? (
                  <Pressable
                    onPress={openChildren}
                    style={styles.childrenBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver subcategorías de ${item.title}`}
                  >
                    <Ionicons name="chevron-forward" size={20} color={familyColors.accent} />
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
  },
  innerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
  },
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  navBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  doneBtn: {
    minWidth: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  title: {
    flex: 1,
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
  },
  done: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
  },
  inputWrap: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    paddingVertical: SPACING.sm,
  },
  list: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.sm,
  },
  empty: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: SPACING.xl,
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    gap: SPACING.xs,
  },
  option: {
    flex: 1,
    minHeight: TOUCH_TARGET_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
  },
  optionCode: {
    fontFamily: FONT_KEYS.monoBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  childrenBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
});
