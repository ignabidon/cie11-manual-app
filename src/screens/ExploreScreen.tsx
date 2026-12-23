import React, { useEffect, useState } from 'react';
import { BackHandler, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { EntityRow } from '../components/EntityRow';
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getChapters, getChildren } from '../services/catalog';
import { AppPalette } from '../theme/colors';
import { EntitySummary } from '../types/icd11';

interface ExploreScreenProps {
  palette: AppPalette;
  onOpenEntity: (id: number) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ palette, onOpenEntity }) => {
  const db = useSQLiteContext();
  const [path, setPath] = useState<EntitySummary[]>([]);
  const [items, setItems] = useState<EntitySummary[]>([]);
  const current = path[path.length - 1];
  const currentId = current?.id;

  useEffect(() => {
    let active = true;
    const load = currentId === undefined ? getChapters(db) : getChildren(db, currentId);
    load.then((next) => {
      if (active) setItems(next);
    });
    return () => {
      active = false;
    };
  }, [db, currentId]);

  useEffect(() => {
    if (currentId === undefined) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setPath((prev) => prev.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [currentId]);

  const handlePress = (item: EntitySummary) => {
    if (item.hasChildren) {
      setPath((prev) => [...prev, item]);
    } else {
      onOpenEntity(item.id);
    }
  };

  const previous = path[path.length - 2];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {current ? (
        <View
          style={[
            styles.header,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <Pressable
            onPress={() => setPath((prev) => prev.slice(0, -1))}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver al nivel anterior"
          >
            <Ionicons name="arrow-back" size={20} color={palette.primary} />
            <Text style={[styles.backText, { color: palette.primary }]} numberOfLines={1}>
              {previous?.title ?? 'Todos los capítulos'}
            </Text>
          </Pressable>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {current.code ? `${current.code} · ${current.title}` : current.title}
          </Text>
          <Pressable
            onPress={() => onOpenEntity(current.id)}
            style={[styles.detailButton, { backgroundColor: palette.primarySoft }]}
            accessibilityRole="button"
          >
            <Text style={[styles.detailText, { color: palette.primary }]}>Ver ficha</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        key={currentId ?? 'chapters'}
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) =>
          item.kind === 'chapter' ? (
            <Pressable
              onPress={() => handlePress(item)}
              accessibilityRole="button"
              style={[
                styles.chapterCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View
                style={[
                  styles.chapterNumber,
                  { backgroundColor: CHAPTER_STYLES[item.chapter]?.accentColor ?? palette.primary },
                ]}
              >
                <Text style={styles.chapterNumberText}>{item.chapter}</Text>
              </View>
              <Text style={[styles.chapterTitle, { color: palette.textPrimary }]}>{item.title}</Text>
              <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
            </Pressable>
          ) : (
            <EntityRow
              entity={item}
              palette={palette}
              onPress={() => handlePress(item)}
              trailing={
                <Ionicons
                  name={item.hasChildren ? 'chevron-forward' : 'document-text-outline'}
                  size={18}
                  color={palette.textMuted}
                />
              }
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 23,
  },
  detailButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  detailText: {
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    padding: 16,
    paddingBottom: 28,
    gap: 10,
  },
  chapterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  chapterNumber: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterNumberText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  chapterTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
});
