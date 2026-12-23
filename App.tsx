import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { DiagnosisDetailModal } from './src/components/DiagnosisDetailModal';
import { AboutScreen } from './src/screens/AboutScreen';
import { BookmarksScreen } from './src/screens/BookmarksScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { DATABASE_NAME, getByCodes, getEntity } from './src/services/catalog';
import {
  loadBookmarkCodes,
  loadRecentConsultations,
  recordRecentConsultation,
  removeLegacyApiData,
  saveBookmarkCodes,
} from './src/storage/localStore';
import { DARK_PALETTE, LIGHT_PALETTE } from './src/theme/colors';
import { Entity, RecentConsultation } from './src/types/icd11';

type TabKey = 'search' | 'chapters' | 'bookmarks' | 'about';

const DATABASE_ASSET = { assetId: require('./assets/cie11-mms-es.db') };

function MainAppContent() {
  const db = useSQLiteContext();
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('search');
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [navigationNotice, setNavigationNotice] = useState<string | null>(null);
  const [bookmarkCodes, setBookmarkCodes] = useState<string[]>([]);
  const [recentList, setRecentList] = useState<RecentConsultation[]>([]);

  const effectiveScheme = themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const palette = effectiveScheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  useEffect(() => {
    (async () => {
      const [savedBookmarks, savedRecent] = await Promise.all([
        loadBookmarkCodes(),
        loadRecentConsultations(),
        removeLegacyApiData(),
      ]);
      setBookmarkCodes(savedBookmarks);
      setRecentList(savedRecent);
    })();
  }, []);

  const handleOpenEntity = async (id: number) => {
    setNavigationNotice(null);
    const entity = await getEntity(db, id);
    if (!entity) return;
    setSelectedEntity(entity);
    if (entity.kind === 'category' && entity.code) {
      setRecentList(
        await recordRecentConsultation({
          code: entity.code,
          title: entity.title,
          chapterNumber: entity.chapter,
        })
      );
    }
  };

  const handleOpenCode = async (code: string) => {
    const [match] = await getByCodes(db, [code]);
    if (match) {
      await handleOpenEntity(match.id);
    } else {
      setNavigationNotice(`El código ${code} no existe en la versión 2026-01 de la CIE-11.`);
    }
  };

  const handleToggleBookmark = async (code: string) => {
    const exists = bookmarkCodes.includes(code);
    const next = exists
      ? bookmarkCodes.filter((c) => c !== code)
      : [code, ...bookmarkCodes];
    setBookmarkCodes(next);
    await saveBookmarkCodes(next);
  };

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: 'search', label: 'Buscar', icon: 'search-outline', activeIcon: 'search' },
    { key: 'chapters', label: 'Capítulos', icon: 'library-outline', activeIcon: 'library' },
    { key: 'bookmarks', label: 'Guardados', icon: 'bookmark-outline', activeIcon: 'bookmark' },
    { key: 'about', label: 'Acerca de', icon: 'information-circle-outline', activeIcon: 'information-circle' },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.surface }]} edges={['top', 'left', 'right']}>
      <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />

      {/* Encabezado clínico compacto */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View style={styles.brandRow}>
          <View style={[styles.logoMark, { backgroundColor: palette.primary }]}>
            <Text style={[styles.logoMarkText, { color: palette.primaryOn }]}>11</Text>
          </View>
          <View>
            <Text style={[styles.appTitle, { color: palette.textPrimary }]}>
              Manual CIE-11
            </Text>
            <Text style={[styles.appSubtitle, { color: palette.textMuted }]}>
              Clasificación Internacional de Enfermedades · OMS
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            setThemeOverride(effectiveScheme === 'dark' ? 'light' : 'dark')
          }
          style={[styles.themeBtn, { backgroundColor: palette.surfaceMuted }]}
          accessibilityRole="button"
          accessibilityLabel="Cambiar tema claro u oscuro"
        >
          <Ionicons
            name={effectiveScheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={19}
            color={palette.textPrimary}
          />
        </Pressable>
      </View>

      {navigationNotice && !selectedEntity && (
        <Text
          accessibilityRole="alert"
          style={[styles.navigationNotice, { color: palette.textPrimary }]}
        >
          {navigationNotice}
        </Text>
      )}

      {/* Contenido de la pestaña activa */}
      <View style={[styles.mainBody, { backgroundColor: palette.background }]}>
        {activeTab === 'search' && (
          <SearchScreen
            palette={palette}
            bookmarkCodes={bookmarkCodes}
            onOpenEntity={handleOpenEntity}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'chapters' && (
          <ExploreScreen palette={palette} onOpenEntity={handleOpenEntity} />
        )}
        {activeTab === 'bookmarks' && (
          <BookmarksScreen
            palette={palette}
            bookmarkCodes={bookmarkCodes}
            recentConsultations={recentList}
            onOpenCode={handleOpenCode}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'about' && <AboutScreen palette={palette} />}
      </View>

      {/* Barra de navegación inferior móvil */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.bottomBarSafe,
          { backgroundColor: palette.surface, borderTopColor: palette.border },
        ]}
      >
        <View style={styles.bottomBar}>
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={styles.tabBtn}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Ionicons
                  name={selected ? tab.activeIcon : tab.icon}
                  size={22}
                  color={selected ? palette.primary : palette.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: selected ? palette.primary : palette.textMuted,
                      fontWeight: selected ? '700' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Modal de ficha diagnóstica CIE-11 */}
      <DiagnosisDetailModal
        entity={selectedEntity}
        isBookmarked={selectedEntity?.code ? bookmarkCodes.includes(selectedEntity.code) : false}
        palette={palette}
        onClose={() => setSelectedEntity(null)}
        onToggleBookmark={handleToggleBookmark}
        onOpenEntity={handleOpenEntity}
      />
    </SafeAreaView>
  );
}

export default function App() {
  const [loadError, setLoadError] = useState(false);
  const handleLoadError = useCallback(() => setLoadError(true), []);

  return (
    <SafeAreaProvider>
      {loadError ? (
        <View style={styles.loading}>
          <Text style={styles.loadingText}>
            No se pudo abrir la CIE-11 guardada en el dispositivo. Verifique que haya espacio libre y
            vuelva a abrir la app.
          </Text>
        </View>
      ) : (
        <SQLiteProvider
          databaseName={DATABASE_NAME}
          assetSource={DATABASE_ASSET}
          onError={handleLoadError}
        >
          <MainAppContent />
        </SQLiteProvider>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  appTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  appSubtitle: {
    fontSize: 11,
    fontWeight: '500',
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  navigationNotice: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 13,
  },
  mainBody: {
    flex: 1,
  },
  bottomBarSafe: {
    borderTopWidth: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    height: 58,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 11,
  },
});
