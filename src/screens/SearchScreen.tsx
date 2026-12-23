import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllChapters,
  getChapterByNumber,
  searchHybridCatalog,
} from '../services/hybridRepository';
import { isWhoApiConfigured } from '../services/whoIcd11Api';
import { AppPalette } from '../theme/colors';
import { ICD11Entity, SearchMatchInfo, WHOApiCredentials } from '../types/icd11';

interface SearchScreenProps {
  palette: AppPalette;
  apiConfig: WHOApiCredentials;
  bookmarkCodes: string[];
  onSelectEntity: (entity: ICD11Entity) => void;
  onToggleBookmark: (code: string) => void;
}

const QUICK_SUGGESTIONS = [
  '5A11',
  'Depresión',
  'Hipertensión',
  'Asma',
  'Migraña',
  'TEA',
  'COVID-19',
  'Dolor crónico',
];

const MATCH_FIELD_LABELS: Record<SearchMatchInfo['matchedField'], string> = {
  code: 'Código exacto',
  title: 'Título oficial',
  synonym: 'Sinónimo clínico',
  inclusion: 'Inclusión',
  definition: 'Definición',
};

export const SearchScreen: React.FC<SearchScreenProps> = ({
  palette,
  apiConfig,
  bookmarkCodes,
  onSelectEntity,
  onToggleBookmark,
}) => {
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState<string | null>(null);
  const [results, setResults] = useState<SearchMatchInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [usedWhoApi, setUsedWhoApi] = useState(false);
  const [apiWarning, setApiWarning] = useState<string | undefined>(undefined);

  const chapters = getAllChapters();
  const whoReady = isWhoApiConfigured(apiConfig);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      const response = await searchHybridCatalog(query, apiConfig, chapterFilter);
      if (active) {
        setResults(response.results);
        setUsedWhoApi(response.usedWhoApi);
        setApiWarning(response.apiWarning);
        setIsLoading(false);
      }
    }, query.trim() && whoReady ? 260 : 40);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, chapterFilter, apiConfig, whoReady]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {/* Buscador principal */}
      <View style={[styles.searchBoxWrap, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <View
          style={[
            styles.searchInputRow,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search-outline" size={20} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar código (ej. 5A11, BA00) o diagnóstico..."
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.textPrimary }]}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <Ionicons name="close-circle" size={20} color={palette.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Sugerencias rápidas cuando el buscador está vacío */}
        {query.trim().length === 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {QUICK_SUGGESTIONS.map((term) => (
              <Pressable
                key={term}
                onPress={() => setQuery(term)}
                style={[
                  styles.quickChip,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.quickChipText, { color: palette.textSecondary }]}>
                  {term}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Filtro rápido por capítulo */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chapterFilterRow}
        >
          <Pressable
            onPress={() => setChapterFilter(null)}
            style={[
              styles.filterPill,
              {
                backgroundColor: chapterFilter === null ? palette.primary : palette.surface,
                borderColor: chapterFilter === null ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={{
                color: chapterFilter === null ? palette.primaryOn : palette.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Todos (28 cap.)
            </Text>
          </Pressable>

          {chapters.map((ch) => {
            const selected = chapterFilter === ch.number;
            return (
              <Pressable
                key={ch.number}
                onPress={() => setChapterFilter(selected ? null : ch.number)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: selected ? palette.primary : palette.surface,
                    borderColor: selected ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: selected ? palette.primaryOn : palette.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {ch.number} · {ch.shortTitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Barra de estado de resultados */}
      <View style={styles.statusBar}>
        <Text style={[styles.resultCountText, { color: palette.textMuted }]}>
          {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          {usedWhoApi ? ' · Catálogo híbrido + OMS API' : ' · Catálogo local en español'}
        </Text>
        {isLoading && <ActivityIndicator size="small" color={palette.primary} />}
      </View>

      {apiWarning && (
        <View style={[styles.warningStrip, { backgroundColor: palette.warningBg }]}>
          <Text style={[styles.warningStripText, { color: palette.warningText }]}>
            {apiWarning}
          </Text>
        </View>
      )}

      {/* Lista de diagnósticos y categorías */}
      <FlatList
        data={results}
        keyExtractor={(item) => `${item.entity.source}-${item.entity.code}-${item.entity.id}`}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="medkit-outline" size={40} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              Sin coincidencias para «{query}»
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textMuted }]}>
              Pruebe con otro término clínico, sinónimo o active sus credenciales de la API oficial de la OMS en la pestaña OMS API para consultar el árbol completo.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const { entity, matchedField } = item;
          const chapter = getChapterByNumber(entity.chapterNumber);
          const saved = bookmarkCodes.includes(entity.code);

          return (
            <Pressable
              onPress={() => onSelectEntity(entity)}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardBadges}>
                  <View
                    style={[
                      styles.codeBadge,
                      {
                        backgroundColor:
                          entity.level === 'block' ? palette.primarySoft : palette.codeBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.codeBadgeText,
                        {
                          color:
                            entity.level === 'block' ? palette.primary : palette.codeText,
                        },
                      ]}
                    >
                      {entity.code}
                    </Text>
                  </View>

                  <Text style={[styles.chapterTag, { color: palette.textMuted }]} numberOfLines={1}>
                    Cap. {entity.chapterNumber} · {chapter?.shortTitle}
                  </Text>
                </View>

                <Pressable
                  onPress={() => onToggleBookmark(entity.code)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={saved ? 'Quitar marcador' : 'Guardar diagnóstico'}
                >
                  <Ionicons
                    name={saved ? 'bookmark' : 'bookmark-outline'}
                    size={20}
                    color={saved ? palette.primary : palette.textMuted}
                  />
                </Pressable>
              </View>

              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                {entity.title}
              </Text>

              <Text
                style={[styles.cardDefinition, { color: palette.textSecondary }]}
                numberOfLines={2}
              >
                {entity.definition}
              </Text>

              <View style={styles.cardFooter}>
                {query.trim().length > 0 && (
                  <View style={[styles.matchTag, { backgroundColor: palette.surfaceMuted }]}>
                    <Text style={[styles.matchTagText, { color: palette.textSecondary }]}>
                      {MATCH_FIELD_LABELS[matchedField]}
                    </Text>
                  </View>
                )}
                {entity.postcoordinationAxes && entity.postcoordinationAxes.length > 0 && (
                  <View style={[styles.matchTag, { backgroundColor: palette.primarySoft }]}>
                    <Text style={[styles.matchTagText, { color: palette.primary }]}>
                      Postcoordinable (&)
                    </Text>
                  </View>
                )}
              </View>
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
  searchBoxWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chapterFilterRow: {
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  warningStrip: {
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  warningStripText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  codeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  codeBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  chapterTag: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  cardDefinition: {
    fontSize: 13,
    lineHeight: 19,
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  matchTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  matchTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
