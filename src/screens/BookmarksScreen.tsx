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
import { CHAPTER_STYLES } from '../data/chapterStyles';
import { getByCodes } from '../services/catalog';
import { AppPalette } from '../theme/colors';
import { EntitySummary, RecentConsultation } from '../types/icd11';

interface BookmarksScreenProps {
  palette: AppPalette;
  bookmarkCodes: string[];
  recentConsultations: RecentConsultation[];
  onOpenCode: (code: string) => void;
  onToggleBookmark: (code: string) => void;
}

export const BookmarksScreen: React.FC<BookmarksScreenProps> = ({
  palette,
  bookmarkCodes,
  recentConsultations,
  onOpenCode,
  onToggleBookmark,
}) => {
  const db = useSQLiteContext();
  const [saved, setSaved] = useState<Record<string, EntitySummary>>({});

  useEffect(() => {
    let active = true;
    getByCodes(db, bookmarkCodes).then((entities) => {
      if (active) setSaved(Object.fromEntries(entities.map((item) => [item.code, item])));
    });
    return () => {
      active = false;
    };
  }, [db, bookmarkCodes]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Diagnósticos guardados */}
      <View style={styles.sectionHeader}>
        <Ionicons name="bookmark" size={18} color={palette.primary} />
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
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
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>
            Guarde códigos frecuentes tocando el ícono de marcador en cualquier diagnóstico para tenerlos disponibles al instante en consulta o guardia.
          </Text>
        </View>
      ) : (
        bookmarkCodes.map((code) => {
          const entity = saved[code];
          return (
            <Pressable
              key={code}
              onPress={() => onOpenCode(code)}
              style={[
                styles.rowCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.codePill, { backgroundColor: palette.codeBg }]}>
                <Text style={[styles.codeText, { color: palette.codeText }]}>{code}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {entity?.title ?? `Código guardado ${code}`}
                </Text>
                {entity && (
                  <Text style={[styles.rowSubtitle, { color: palette.textMuted }]}>
                    Cap. {entity.chapter} · {CHAPTER_STYLES[entity.chapter]?.shortTitle}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => onToggleBookmark(code)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Quitar ${code} de favoritos`}
              >
                <Ionicons name="trash-outline" size={19} color={palette.textMuted} />
              </Pressable>
            </Pressable>
          );
        })
      )}

      {/* Historial reciente */}
      <View style={[styles.sectionHeader, { marginTop: 14 }]}>
        <Ionicons name="time-outline" size={19} color={palette.accentTeal} />
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Consultas recientes ({recentConsultations.length})
        </Text>
      </View>

      {recentConsultations.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>
            Los diagnósticos y categorías que abra durante su sesión aparecerán aquí automáticamente.
          </Text>
        </View>
      ) : (
        recentConsultations.map((item) => (
          <Pressable
            key={`${item.code}-${item.timestamp}`}
            onPress={() => onOpenCode(item.code)}
            style={[
              styles.rowCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={[styles.codePill, { backgroundColor: palette.primarySoft }]}>
              <Text style={[styles.codeText, { color: palette.primary }]}>{item.code}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.rowSubtitle, { color: palette.textMuted }]}>
                Capítulo {item.chapterNumber}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
          </Pressable>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  codePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  codeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});
