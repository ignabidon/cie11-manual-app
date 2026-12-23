import React, { useEffect, useState } from 'react';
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
import { DiagnosisDetailModal } from './src/components/DiagnosisDetailModal';
import { ApiSettingsScreen } from './src/screens/ApiSettingsScreen';
import { BookmarksScreen } from './src/screens/BookmarksScreen';
import { ChaptersScreen } from './src/screens/ChaptersScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { getEntityByCode } from './src/services/hybridRepository';
import { fetchWhoEntityDetails, isWhoApiConfigured } from './src/services/whoIcd11Api';
import {
  cacheWhoEntity,
  DEFAULT_WHO_CONFIG,
  loadBookmarkCodes,
  loadCachedWhoEntities,
  loadRecentConsultations,
  loadWhoApiConfig,
  recordRecentConsultation,
  saveBookmarkCodes,
  saveWhoApiConfig,
} from './src/storage/localStore';
import { DARK_PALETTE, LIGHT_PALETTE } from './src/theme/colors';
import { ICD11Entity, RecentConsultation, WHOApiCredentials } from './src/types/icd11';

type TabKey = 'search' | 'chapters' | 'bookmarks' | 'api';

function MainAppContent() {
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('search');
  const [selectedEntity, setSelectedEntity] = useState<ICD11Entity | null>(null);
  const [navigationNotice, setNavigationNotice] = useState<string | null>(null);
  const [bookmarkCodes, setBookmarkCodes] = useState<string[]>([]);
  const [recentList, setRecentList] = useState<RecentConsultation[]>([]);
  const [apiConfig, setApiConfig] = useState<WHOApiCredentials>(DEFAULT_WHO_CONFIG);
  const [cachedEntities, setCachedEntities] = useState<Record<string, ICD11Entity>>({});

  const effectiveScheme = themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const palette = effectiveScheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  useEffect(() => {
    (async () => {
      const [savedBookmarks, savedRecent, savedConfig, savedCache] = await Promise.all([
        loadBookmarkCodes(),
        loadRecentConsultations(),
        loadWhoApiConfig(),
        loadCachedWhoEntities(),
      ]);
      setBookmarkCodes(savedBookmarks);
      setRecentList(savedRecent);
      setApiConfig(savedConfig);
      setCachedEntities(savedCache);
    })();
  }, []);

  const handleOpenEntity = async (entity: ICD11Entity) => {
    setNavigationNotice(null);
    setSelectedEntity(entity);
    const updatedRecent = await recordRecentConsultation({
      code: entity.code,
      title: entity.title,
      chapterNumber: entity.chapterNumber,
    });
    setRecentList(updatedRecent);

    // Si proviene de búsqueda resumida OMS API, hidrata detalles completos en segundo plano
    if (entity.source === 'who-api' && isWhoApiConfigured(apiConfig)) {
      try {
        const detailed = await fetchWhoEntityDetails(entity.id, apiConfig);
        if (detailed) {
          await cacheWhoEntity(detailed);
          setCachedEntities((prev) => ({ ...prev, [detailed.code.toUpperCase()]: detailed }));
          setSelectedEntity((current) =>
            current && current.code === entity.code ? detailed : current
          );
        }
      } catch {
        // Mantiene la entidad resumida si no hay conectividad momentánea
      }
    }
  };

  const handleNavigateToCode = async (code: string) => {
    setNavigationNotice(null);
    let target: ICD11Entity | undefined;
    try {
      target = await getEntityByCode(code, apiConfig);
    } catch {
      setNavigationNotice(`No se pudo consultar ${code}. Revise la conexión e intente de nuevo.`);
      return;
    }
    if (target) {
      await handleOpenEntity(target);
    } else {
      setNavigationNotice(`El código ${code} todavía no está disponible en la app.`);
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

  const handleSaveApiConfig = async (nextConfig: WHOApiCredentials) => {
    setApiConfig(nextConfig);
    await saveWhoApiConfig(nextConfig);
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
    { key: 'api', label: 'OMS API', icon: 'options-outline', activeIcon: 'options' },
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

      <View style={[styles.sampleNotice, { backgroundColor: palette.warningBg }]}>
        <Text style={[styles.sampleNoticeText, { color: palette.warningText }]}>
          Prototipo con una muestra de códigos sin validar. No usar para codificar ni para decisiones clínicas.
        </Text>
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
            apiConfig={apiConfig}
            bookmarkCodes={bookmarkCodes}
            onSelectEntity={handleOpenEntity}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'chapters' && (
          <ChaptersScreen palette={palette} onSelectEntity={handleOpenEntity} />
        )}
        {activeTab === 'bookmarks' && (
          <BookmarksScreen
            palette={palette}
            bookmarkCodes={bookmarkCodes}
            recentConsultations={recentList}
            cachedEntities={cachedEntities}
            onOpenCode={handleNavigateToCode}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'api' && (
          <ApiSettingsScreen
            palette={palette}
            config={apiConfig}
            onSaveConfig={handleSaveApiConfig}
          />
        )}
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
        isBookmarked={selectedEntity ? bookmarkCodes.includes(selectedEntity.code) : false}
        palette={palette}
        notice={navigationNotice}
        onClose={() => {
          setSelectedEntity(null);
          setNavigationNotice(null);
        }}
        onToggleBookmark={handleToggleBookmark}
        onNavigateToCode={handleNavigateToCode}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainAppContent />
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
  sampleNotice: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sampleNoticeText: {
    fontSize: 12,
    fontWeight: '600',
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
