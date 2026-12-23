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
import { useFonts } from 'expo-font';
import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import {
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
} from '@expo-google-fonts/ibm-plex-mono';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { BrandMark, SplashArtwork } from './src/components/art/AtelierArtworks';
import { DiagnosisDetailModal } from './src/components/DiagnosisDetailModal';
import { ApiSettingsScreen } from './src/screens/ApiSettingsScreen';
import { BookmarksScreen } from './src/screens/BookmarksScreen';
import { ChaptersScreen } from './src/screens/ChaptersScreen';
import { HomeScreen } from './src/screens/HomeScreen';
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
import {
  FamilyId,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getPalette,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from './src/theme';
import { ICD11Entity, RecentConsultation, WHOApiCredentials } from './src/types/icd11';

type TabKey = 'home' | 'search' | 'chapters' | 'bookmarks';

function MainAppContent() {
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [previousTab, setPreviousTab] = useState<TabKey>('home');
  const [showSettings, setShowSettings] = useState(false);
  const [chapterFamilyJump, setChapterFamilyJump] = useState<FamilyId | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<ICD11Entity | null>(null);
  const [bookmarkCodes, setBookmarkCodes] = useState<string[]>([]);
  const [recentList, setRecentList] = useState<RecentConsultation[]>([]);
  const [apiConfig, setApiConfig] = useState<WHOApiCredentials>(DEFAULT_WHO_CONFIG);
  const [cachedEntities, setCachedEntities] = useState<Record<string, ICD11Entity>>({});

  const [fontsLoaded, fontError] = useFonts({
    [FONT_KEYS.sans]: AtkinsonHyperlegible_400Regular,
    [FONT_KEYS.sansBold]: AtkinsonHyperlegible_700Bold,
    [FONT_KEYS.mono]: IBMPlexMono_500Medium,
    [FONT_KEYS.monoBold]: IBMPlexMono_600SemiBold,
    [FONT_KEYS.display]: Fraunces_600SemiBold,
  });

  const effectiveScheme = themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const palette = getPalette(effectiveScheme);
  const whoConfigured = isWhoApiConfigured(apiConfig);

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

  if (!fontsLoaded && !fontError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
        <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />
        <SplashArtwork palette={palette} />
      </SafeAreaView>
    );
  }

  const handleOpenEntity = async (entity: ICD11Entity) => {
    setSelectedEntity(entity);
    const updatedRecent = await recordRecentConsultation({
      code: entity.code,
      title: entity.title,
      chapterNumber: entity.chapterNumber,
    });
    setRecentList(updatedRecent);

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
    const target = await getEntityByCode(code, apiConfig);
    if (target) {
      await handleOpenEntity(target);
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

  const handleSelectTab = (tab: TabKey) => {
    setShowSettings(false);
    setActiveTab(tab);
  };

  const handleOpenSettings = () => {
    setPreviousTab(activeTab);
    setShowSettings(true);
  };

  const handleJumpToFamily = (familyId: FamilyId) => {
    setChapterFamilyJump(familyId);
    setShowSettings(false);
    setActiveTab('chapters');
  };

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: 'home', label: 'Inicio', icon: 'home-outline', activeIcon: 'home' },
    { key: 'search', label: 'Buscar', icon: 'search-outline', activeIcon: 'search' },
    { key: 'chapters', label: 'Capítulos', icon: 'library-outline', activeIcon: 'library' },
    { key: 'bookmarks', label: 'Guardados', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  ];

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.surface }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />

      {/* Barra superior serena (controles >= 48x48 dp) */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <Pressable
          onPress={() => handleSelectTab('home')}
          style={styles.brandRow}
          accessibilityRole="button"
          accessibilityLabel="Ir al inicio de Manual CIE-11"
        >
          <BrandMark palette={palette} size={34} />
          <View style={styles.brandTextWrap}>
            <Text
              style={[styles.appTitle, { color: palette.textPrimary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
            >
              Manual CIE-11
            </Text>
            <Text
              style={[styles.appSubtitle, { color: palette.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
            >
              Offline · Español
            </Text>
          </View>
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            onPress={() =>
              setThemeOverride(effectiveScheme === 'dark' ? 'light' : 'dark')
            }
            style={({ pressed }) => [
              styles.headerIconBtn,
              { backgroundColor: pressed ? palette.surfaceMuted : 'transparent' },
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              effectiveScheme === 'dark'
                ? 'Cambiar a modo claro'
                : 'Cambiar a modo oscuro'
            }
          >
            <Ionicons
              name={effectiveScheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={21}
              color={palette.textPrimary}
            />
          </Pressable>

          <Pressable
            onPress={() => (showSettings ? setShowSettings(false) : handleOpenSettings())}
            style={({ pressed }) => [
              styles.headerIconBtn,
              {
                backgroundColor:
                  showSettings || pressed ? palette.primarySoft : 'transparent',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ajustes de la API de la OMS y Acerca de"
          >
            <Ionicons
              name={showSettings ? 'options' : 'options-outline'}
              size={21}
              color={showSettings ? palette.primary : palette.textPrimary}
            />
            {whoConfigured && (
              <View
                style={[
                  styles.apiDot,
                  { backgroundColor: palette.accentTeal, borderColor: palette.surface },
                ]}
              />
            )}
          </Pressable>
        </View>
      </View>

      {/* Contenido activo */}
      <View style={[styles.mainBody, { backgroundColor: palette.background }]}>
        {showSettings ? (
          <ApiSettingsScreen
            palette={palette}
            config={apiConfig}
            onSaveConfig={handleSaveApiConfig}
            onBack={() => {
              setShowSettings(false);
              setActiveTab(previousTab);
            }}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeScreen
                palette={palette}
                bookmarkCodes={bookmarkCodes}
                recentConsultations={recentList}
                cachedEntities={cachedEntities}
                onGoToSearch={() => handleSelectTab('search')}
                onSelectFamily={handleJumpToFamily}
                onOpenCode={handleNavigateToCode}
                onOpenSettings={handleOpenSettings}
              />
            )}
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
              <ChaptersScreen
                palette={palette}
                initialFamilyFilter={chapterFamilyJump}
                onClearInitialFamilyFilter={() => setChapterFamilyJump(null)}
                onSelectEntity={handleOpenEntity}
              />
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
          </>
        )}
      </View>

      {/* Navegación inferior de 4 pestañas (>= 56 dp) */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.bottomBarSafe,
          { backgroundColor: palette.surface, borderTopColor: palette.border },
        ]}
      >
        <View style={styles.bottomBar}>
          {tabs.map((tab) => {
            const selected = !showSettings && activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => handleSelectTab(tab.key)}
                style={styles.tabBtn}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={tab.label}
              >
                <View
                  style={[
                    styles.tabIndicator,
                    {
                      backgroundColor: selected ? palette.primarySoft : 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name={selected ? tab.activeIcon : tab.icon}
                    size={21}
                    color={selected ? palette.primary : palette.textMuted}
                  />
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: selected ? palette.primary : palette.textMuted,
                      fontFamily: selected ? FONT_KEYS.sansBold : FONT_KEYS.sans,
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.chrome}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Ficha diagnóstica CIE-11 */}
      <DiagnosisDetailModal
        entity={selectedEntity}
        isBookmarked={selectedEntity ? bookmarkCodes.includes(selectedEntity.code) : false}
        palette={palette}
        onClose={() => setSelectedEntity(null)}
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
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    minHeight: 56,
  },
  brandRow: {
    minHeight: TOUCH_TARGET_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 1,
    paddingRight: SPACING.sm,
  },
  brandTextWrap: {
    flexShrink: 1,
  },
  appTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 17,
    lineHeight: 20,
  },
  appSubtitle: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    lineHeight: 15,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apiDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  mainBody: {
    flex: 1,
  },
  bottomBarSafe: {
    borderTopWidth: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    minHeight: 62,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: SPACING.xs,
  },
  tabBtn: {
    flex: 1,
    minHeight: TOUCH_TARGET_MIN + 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabIndicator: {
    width: 48,
    height: 28,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontWeight: 'normal',
    fontSize: 12,
    lineHeight: 15,
  },
});
