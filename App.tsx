import React, { Suspense, useCallback, useEffect, useState } from 'react';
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
import { AboutScreen } from './src/screens/AboutScreen';
import { BookmarksScreen } from './src/screens/BookmarksScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { DATABASE_NAME, getByCodes, getEntity } from './src/services/catalog';
import {
  loadBookmarkCodes,
  loadRecentConsultations,
  recordRecentConsultation,
  removeLegacyApiData,
  saveBookmarkCodes,
} from './src/storage/localStore';
import {
  AppPalette,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  getPalette,
  RADII,
  SPACING,
  ThemeMode,
  TOUCH_TARGET_MIN,
} from './src/theme';
import { Entity, EntitySummary, RecentConsultation } from './src/types/icd11';

type TabKey = 'home' | 'search' | 'chapters' | 'bookmarks';

const DATABASE_ASSET = { assetId: require('./assets/cie11-mms-es.db') };

interface MainAppContentProps {
  effectiveScheme: ThemeMode;
  palette: AppPalette;
  onToggleTheme: () => void;
}

function MainAppContent({
  effectiveScheme,
  palette,
  onToggleTheme,
}: MainAppContentProps) {
  const db = useSQLiteContext();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [previousTab, setPreviousTab] = useState<TabKey>('home');
  const [showAbout, setShowAbout] = useState(false);
  const [chapterJump, setChapterJump] = useState<EntitySummary | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [navigationNotice, setNavigationNotice] = useState<string | null>(null);
  const [bookmarkCodes, setBookmarkCodes] = useState<string[]>([]);
  const [recentList, setRecentList] = useState<RecentConsultation[]>([]);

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

  const handleSelectTab = (tab: TabKey) => {
    setShowAbout(false);
    setNavigationNotice(null);
    setChapterJump(null);
    setActiveTab(tab);
  };

  const handleOpenAbout = () => {
    setPreviousTab(activeTab);
    setShowAbout(true);
  };

  const handleOpenChapter = useCallback((chapter: EntitySummary) => {
    setChapterJump(chapter);
    setShowAbout(false);
    setNavigationNotice(null);
    setActiveTab('chapters');
  }, []);

  const handleGoToChapters = useCallback(() => {
    setChapterJump(null);
    setShowAbout(false);
    setNavigationNotice(null);
    setActiveTab('chapters');
  }, []);

  const handleClearChapterJump = useCallback(() => {
    setChapterJump(null);
  }, []);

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
              2026-01 · Sin conexión
            </Text>
          </View>
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            onPress={onToggleTheme}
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
            onPress={() => (showAbout ? setShowAbout(false) : handleOpenAbout())}
            style={({ pressed }) => [
              styles.headerIconBtn,
              {
                backgroundColor:
                  showAbout || pressed ? palette.primarySoft : 'transparent',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Acerca de, fuente CIE-11 y licencia"
          >
            <Ionicons
              name={showAbout ? 'information-circle' : 'information-circle-outline'}
              size={22}
              color={showAbout ? palette.primary : palette.textPrimary}
            />
          </Pressable>
        </View>
      </View>

      {navigationNotice && !selectedEntity && (
        <View
          style={[
            styles.noticeStrip,
            { backgroundColor: palette.warningBg, borderBottomColor: palette.warningBorder },
          ]}
        >
          <Text
            accessibilityRole="alert"
            style={[styles.navigationNotice, { color: palette.warningText }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            {navigationNotice}
          </Text>
        </View>
      )}

      {/* Contenido de la pestaña activa */}
      <View style={[styles.mainBody, { backgroundColor: palette.background }]}>
        {showAbout ? (
          <AboutScreen
            palette={palette}
            onBack={() => {
              setShowAbout(false);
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
                onGoToSearch={() => handleSelectTab('search')}
                onSelectChapter={handleOpenChapter}
                onGoToChapters={handleGoToChapters}
                onOpenCode={handleOpenCode}
                onOpenAbout={handleOpenAbout}
              />
            )}
            {activeTab === 'search' && (
              <SearchScreen
                palette={palette}
                bookmarkCodes={bookmarkCodes}
                onOpenEntity={handleOpenEntity}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {activeTab === 'chapters' && (
              <ExploreScreen
                palette={palette}
                initialChapter={chapterJump}
                onClearInitialChapter={handleClearChapterJump}
                onOpenEntity={handleOpenEntity}
              />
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
            const selected = !showAbout && activeTab === tab.key;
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

class SqliteErrorBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function App() {
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const [loadError, setLoadError] = useState(false);
  const handleLoadError = useCallback(() => setLoadError(true), []);

  const [fontsLoaded, fontError] = useFonts({
    [FONT_KEYS.sans]: AtkinsonHyperlegible_400Regular,
    [FONT_KEYS.sansBold]: AtkinsonHyperlegible_700Bold,
    [FONT_KEYS.mono]: IBMPlexMono_500Medium,
    [FONT_KEYS.monoBold]: IBMPlexMono_600SemiBold,
    [FONT_KEYS.display]: Fraunces_600SemiBold,
  });

  const effectiveScheme: ThemeMode =
    themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const palette = getPalette(effectiveScheme);

  const splashView = (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />
      <SplashArtwork palette={palette} />
    </SafeAreaView>
  );

  if (!fontsLoaded && !fontError) {
    return <SafeAreaProvider>{splashView}</SafeAreaProvider>;
  }

  return (
    <SafeAreaProvider>
      {loadError ? (
        <SafeAreaView
          style={[
            styles.loading,
            { backgroundColor: palette.background },
          ]}
        >
          <View
            style={[
              styles.errorCard,
              { backgroundColor: palette.dangerBg, borderColor: palette.dangerBorder },
            ]}
          >
            <Text style={[styles.loadingText, { color: palette.dangerText }]}>
              No se pudo abrir la CIE-11 guardada en el dispositivo. Verifique que haya espacio libre (o recargue la página para activar el almacenamiento aislado del navegador) y vuelva a abrir la app.
            </Text>
          </View>
        </SafeAreaView>
      ) : (
        <SqliteErrorBoundary onError={handleLoadError}>
          <Suspense fallback={splashView}>
            <SQLiteProvider
              databaseName={DATABASE_NAME}
              assetSource={DATABASE_ASSET}
              useSuspense
            >
              <MainAppContent
                effectiveScheme={effectiveScheme}
                palette={palette}
                onToggleTheme={() =>
                  setThemeOverride(effectiveScheme === 'dark' ? 'light' : 'dark')
                }
              />
            </SQLiteProvider>
          </Suspense>
        </SqliteErrorBoundary>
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
  noticeStrip: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  navigationNotice: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  errorCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  loadingText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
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
