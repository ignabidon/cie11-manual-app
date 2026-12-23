import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllChapters,
  getLocalEntitiesByChapter,
} from '../services/hybridRepository';
import { AppPalette } from '../theme/colors';
import { ICD11Chapter, ICD11Entity } from '../types/icd11';

interface ChaptersScreenProps {
  palette: AppPalette;
  onSelectEntity: (entity: ICD11Entity) => void;
}

export const ChaptersScreen: React.FC<ChaptersScreenProps> = ({
  palette,
  onSelectEntity,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<ICD11Chapter | null>(null);
  const chapters = getAllChapters();

  if (selectedChapter) {
    const chapterEntities = getLocalEntitiesByChapter(selectedChapter.number);

    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View
          style={[
            styles.chapterDetailHeader,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <Pressable
            onPress={() => setSelectedChapter(null)}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver a los 28 capítulos"
          >
            <Ionicons name="arrow-back" size={20} color={palette.primary} />
            <Text style={[styles.backText, { color: palette.primary }]}>
              Todos los capítulos
            </Text>
          </Pressable>

          <View style={styles.chapterHeroRow}>
            <View
              style={[
                styles.chapterNumberBadge,
                { backgroundColor: selectedChapter.accentColor },
              ]}
            >
              <Text style={styles.chapterNumberText}>{selectedChapter.number}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rangeLabel, { color: palette.textMuted }]}>
                Rango oficial MMS: {selectedChapter.codeRange}
              </Text>
              <Text style={[styles.chapterFullTitle, { color: palette.textPrimary }]}>
                {selectedChapter.title}
              </Text>
            </View>
          </View>

          <Text style={[styles.chapterSummary, { color: palette.textSecondary }]}>
            {selectedChapter.summary}
          </Text>
        </View>

        <FlatList
          data={chapterEntities}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onSelectEntity(item)}
              style={[
                styles.entityRow,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  marginLeft: item.level === 'subcategory' ? 20 : item.parentCode ? 10 : 0,
                },
              ]}
            >
              <View style={styles.entityRowTop}>
                <View
                  style={[
                    styles.entityCodePill,
                    {
                      backgroundColor:
                        item.level === 'block' ? palette.primarySoft : palette.codeBg,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: item.level === 'block' ? palette.primary : palette.codeText,
                      fontSize: 13,
                      fontWeight: '800',
                    }}
                  >
                    {item.code}
                  </Text>
                </View>

                <Text style={[styles.levelText, { color: palette.textMuted }]}>
                  {item.level === 'block'
                    ? 'Bloque'
                    : item.level === 'subcategory'
                      ? 'Subcategoría'
                      : item.level === 'extension'
                        ? 'Extensión'
                        : 'Categoría'}
                </Text>
              </View>

              <Text style={[styles.entityTitle, { color: palette.textPrimary }]}>
                {item.title}
              </Text>
              <Text
                style={[styles.entityDef, { color: palette.textSecondary }]}
                numberOfLines={2}
              >
                {item.definition}
              </Text>
            </Pressable>
          )}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <FlatList
        data={chapters}
        keyExtractor={(item) => item.number}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.introBox}>
            <Text style={[styles.introTitle, { color: palette.textPrimary }]}>
              Estructura completa del CIE-11 (28 capítulos)
            </Text>
            <Text style={[styles.introSubtitle, { color: palette.textSecondary }]}>
              Explore los capítulos clínicos (01–26), la sección de funcionamiento (V) y los códigos de extensión para postcoordinación (X).
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const count = getLocalEntitiesByChapter(item.number).length;
          return (
            <Pressable
              onPress={() => setSelectedChapter(item)}
              style={[
                styles.chapterCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View
                style={[
                  styles.chapterNumberBadge,
                  { backgroundColor: item.accentColor },
                ]}
              >
                <Text style={styles.chapterNumberText}>{item.number}</Text>
              </View>

              <View style={styles.chapterCardBody}>
                <View style={styles.chapterMetaRow}>
                  <Text style={[styles.codeRangePill, { color: palette.primary }]}>
                    {item.codeRange}
                  </Text>
                  <Text style={[styles.countLabel, { color: palette.textMuted }]}>
                    {count} {count === 1 ? 'entrada base' : 'entradas base'}
                  </Text>
                </View>

                <Text style={[styles.chapterCardTitle, { color: palette.textPrimary }]}>
                  {item.title}
                </Text>

                <Text
                  style={[styles.chapterCardSummary, { color: palette.textSecondary }]}
                  numberOfLines={2}
                >
                  {item.summary}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
            </Pressable>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  introBox: {
    paddingBottom: 6,
    gap: 4,
  },
  introTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  introSubtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  listContent: {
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
  chapterNumberBadge: {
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
  chapterCardBody: {
    flex: 1,
    gap: 3,
  },
  chapterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeRangePill: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  countLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  chapterCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  chapterCardSummary: {
    fontSize: 12,
    lineHeight: 17,
  },
  chapterDetailHeader: {
    padding: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chapterHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rangeLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  chapterFullTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
  },
  chapterSummary: {
    fontSize: 13,
    lineHeight: 19,
  },
  entityRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  entityRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entityCodePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  entityTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  entityDef: {
    fontSize: 13,
    lineHeight: 18,
  },
});
