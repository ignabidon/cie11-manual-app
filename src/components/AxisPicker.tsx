import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { getAxisLabel } from '../data/axisLabels';
import { getByIds, getChildren, searchAxisValues } from '../services/catalog';
import { AppPalette } from '../theme/colors';
import { AxisOption, PostcoordinationAxis } from '../types/icd11';

interface AxisPickerProps {
  axis: PostcoordinationAxis;
  selectedIds: number[];
  palette: AppPalette;
  onToggle: (option: AxisOption) => void;
  onClose: () => void;
}

export const AxisPicker: React.FC<AxisPickerProps> = ({
  axis,
  selectedIds,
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
    <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Pressable onPress={goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Volver">
            <Ionicons name="arrow-back" size={22} color={palette.primary} />
          </Pressable>
          <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={2}>
            {current?.title ?? getAxisLabel(axis.axis)}
          </Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.done, { color: palette.primary }]}>Listo</Text>
          </Pressable>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar un valor..."
          placeholderTextColor={palette.textMuted}
          autoCorrect={false}
          style={[
            styles.input,
            {
              backgroundColor: palette.surfaceMuted,
              borderColor: palette.border,
              color: palette.textPrimary,
            },
          ]}
        />
      </View>
      <FlatList
        data={options}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          searching ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>Sin coincidencias.</Text>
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
                  backgroundColor: selected ? palette.primarySoft : palette.surface,
                  borderColor: selected ? palette.primary : palette.border,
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
                    size={20}
                    color={selected ? palette.primary : palette.textMuted}
                  />
                ) : null}
                <Text style={[styles.optionText, { color: palette.textPrimary }]}>
                  {item.title}
                  {item.code ? ` (${item.code})` : ''}
                </Text>
              </Pressable>
              {item.hasChildren ? (
                <Pressable
                  onPress={openChildren}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver opciones de ${item.title}`}
                >
                  <Ionicons name="chevron-forward" size={20} color={palette.primary} />
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    padding: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  done: {
    fontSize: 15,
    fontWeight: '700',
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  list: {
    padding: 16,
    paddingBottom: 32,
    gap: 8,
  },
  empty: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 10,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
