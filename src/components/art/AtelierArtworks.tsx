import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  AppPalette,
  FamilyId,
  FONT_KEYS,
  getFamilyById,
  getFamilySlice,
} from '../../theme';

interface BaseArtProps {
  palette: AppPalette;
}

/**
 * «Umbral de luz» — Obra principal de la pantalla de Inicio.
 * Abstracción (campos serenos), cubismo (planos facetados y trazos de tinta)
 * y surrealismo sutil (puerta arqueada abierta al cielo con escalera suspendida).
 */
export const HomeHeroArtwork: React.FC<
  BaseArtProps & { height?: number; wide?: boolean }
> = ({ palette, height = 188, wide = false }) => {
  const cobalto = getFamilySlice(getFamilyById('cobalto'), palette.mode);
  const teal = getFamilySlice(getFamilyById('teal'), palette.mode);

  return (
    <View
      style={[
        styles.frame,
        {
          height,
          backgroundColor: cobalto.soft,
          borderRadius: wide ? 16 : 0,
          borderWidth: wide ? 1 : 0,
          borderColor: palette.border,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={wide ? '-120 0 630 190' : '0 0 390 190'}
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <LinearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.72" stopColor={palette.background} stopOpacity="0" />
            <Stop offset="1" stopColor={palette.background} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        <Rect x="-160" width="720" height="190" fill={cobalto.soft} />
        {/* Extensiones laterales serenas para viewBox panorámico en tablets */}
        {wide && (
          <G>
            <Polygon points="-160,190 -160,96 0,58 0,190" fill={cobalto.accent} fillOpacity="0.9" />
            <Polygon points="-160,96 0,0 148,16 0,58" fill={palette.artSun} fillOpacity="0.22" />
            <Polygon points="390,54 560,24 560,190 390,190" fill={palette.artSand} fillOpacity="0.92" />
            <Polygon points="390,0 560,0 560,92 390,118" fill={palette.artSky} fillOpacity="0.88" />
          </G>
        )}
        {/* Campo abstracto superior derecho */}
        <Polygon points="246,0 390,0 390,118 292,86" fill={palette.artSky} fillOpacity="0.88" />
        {/* Plano facetado principal izquierdo */}
        <Polygon points="0,190 0,58 148,16 218,190" fill={cobalto.accent} fillOpacity="0.9" />
        {/* Plano cálido derecho (arena) */}
        <Polygon points="148,16 390,54 390,190 218,190" fill={palette.artSand} fillOpacity="0.92" />
        {/* Prisma de luz intermedio */}
        <Polygon points="68,190 218,190 166,94" fill={teal.soft} fillOpacity="0.82" />
        {/* Faceta ámbar translúcida */}
        <Polygon points="0,58 148,16 116,108" fill={palette.artSun} fillOpacity="0.45" />
        {/* Disco solar / marcapáginas */}
        <Circle cx="304" cy="48" r="24" fill={palette.artSun} fillOpacity="0.95" />
        <Circle
          cx="316"
          cy="48"
          r="14"
          fill="#FFF8E7"
          fillOpacity={palette.mode === 'dark' ? '0.2' : '0.38'}
        />

        {/* Motivo surrealista sereno: arco abierto al cielo + escalera geométrica */}
        <Path
          d="M262 174V118A22 22 0 0 1 306 118V174Z"
          fill={palette.artSkyLight}
          stroke={palette.artLine}
          strokeWidth="1.6"
        />
        <Path
          d="M276 174V124A14 14 0 0 1 304 124"
          fill="none"
          stroke={palette.artSky}
          strokeWidth="1.2"
          opacity="0.7"
        />
        <G fill={palette.background} stroke={palette.artLine} strokeWidth="1.3">
          <Rect x="192" y="164" width="28" height="8" />
          <Rect x="206" y="156" width="28" height="8" />
          <Rect x="220" y="148" width="28" height="8" />
          <Rect x="234" y="140" width="28" height="8" />
        </G>

        {/* Trazos cubistas finos de tinta */}
        <G stroke={palette.artLine} strokeWidth="1.15" opacity="0.48" fill="none">
          <Path d="M0 58L218 190" />
          <Path d="M148 16L166 94" />
          <Path d="M390 54L218 190" />
          <Path d="M246 0L292 86" />
        </G>

        <Rect x="-160" width="720" height="190" fill="url(#heroFade)" />
      </Svg>
    </View>
  );
};

/**
 * «Galería de las ocho salas» — Franja panorámica del directorio de capítulos.
 */
export const ChaptersGalleryBanner: React.FC<BaseArtProps & { height?: number }> = ({
  palette,
  height = 88,
}) => {
  const f1 = getFamilySlice(getFamilyById('cobalto'), palette.mode);
  const f2 = getFamilySlice(getFamilyById('teal'), palette.mode);
  const f3 = getFamilySlice(getFamilyById('indigo'), palette.mode);
  const f4 = getFamilySlice(getFamilyById('coral'), palette.mode);
  const f5 = getFamilySlice(getFamilyById('ocre'), palette.mode);
  const f6 = getFamilySlice(getFamilyById('magenta'), palette.mode);
  const f7 = getFamilySlice(getFamilyById('salvia'), palette.mode);
  const f8 = getFamilySlice(getFamilyById('cielo'), palette.mode);

  return (
    <View
      style={[styles.frame, { height, backgroundColor: palette.surfaceMuted }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 88"
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect width="390" height="88" fill={palette.surfaceMuted} />
        <Polygon points="0,88 0,20 74,0 96,88" fill={f1.accent} fillOpacity="0.86" />
        <Polygon points="74,0 132,18 148,88 96,88" fill={f2.accent} fillOpacity="0.72" />
        <Polygon points="132,18 196,0 212,88 148,88" fill={f3.accent} fillOpacity="0.78" />
        <Polygon points="196,0 248,26 266,88 212,88" fill={f8.accent} fillOpacity="0.7" />
        <Polygon points="248,26 300,0 322,88 266,88" fill={f4.accent} fillOpacity="0.76" />
        <Polygon points="300,0 356,18 390,88 322,88" fill={f5.accent} fillOpacity="0.72" />
        <Polygon points="356,18 390,0 390,88" fill={f7.accent} fillOpacity="0.82" />
        <Circle cx="164" cy="24" r="11" fill={palette.artSun} fillOpacity="0.92" />
        <Path
          d="M272 88V52A12 12 0 0 1 296 52V88Z"
          fill={palette.artSkyLight}
          stroke={palette.artLine}
          strokeWidth="1.2"
        />
        <Circle cx="330" cy="30" r="8" fill={f6.soft} fillOpacity="0.85" />
        <G stroke={palette.artLine} strokeWidth="1" opacity="0.38" fill="none">
          <Path d="M0 20L196 88" />
          <Path d="M196 0L322 88" />
          <Path d="M390 18L212 88" />
        </G>
      </Svg>
    </View>
  );
};

/**
 * «Estante de luz» — Franja panorámica de la pestaña Guardados (88 dp),
 * a la misma altura que Capítulos y Buscar.
 */
export const BookmarksBanner: React.FC<BaseArtProps & { height?: number }> = ({
  palette,
  height = 88,
}) => {
  const cobalto = getFamilySlice(getFamilyById('cobalto'), palette.mode);
  const teal = getFamilySlice(getFamilyById('teal'), palette.mode);
  const coral = getFamilySlice(getFamilyById('coral'), palette.mode);
  const ocre = getFamilySlice(getFamilyById('ocre'), palette.mode);

  return (
    <View
      style={[styles.frame, { height, backgroundColor: palette.surfaceMuted }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 88"
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect width="390" height="88" fill={palette.surfaceMuted} />
        <Polygon points="0,88 0,14 142,0 198,88" fill={palette.artSand} fillOpacity="0.92" />
        <Polygon points="142,0 264,22 238,88 198,88" fill={teal.accent} fillOpacity="0.82" />
        <Polygon points="264,22 390,0 390,88 238,88" fill={cobalto.accent} fillOpacity="0.88" />
        <Polygon points="0,88 86,28 148,88" fill={coral.accent} fillOpacity="0.72" />
        <Polygon points="300,88 390,34 390,88" fill={ocre.soft} fillOpacity="0.65" />
        <Circle cx="108" cy="26" r="12" fill={palette.artSun} fillOpacity="0.95" />
        {/* Silueta de marcapáginas arquitectónico */}
        <Path
          d="M276 16H306V74L291 61L276 74Z"
          fill={palette.artSkyLight}
          stroke={palette.artLine}
          strokeWidth="1.2"
        />
        <G stroke={palette.artLine} strokeWidth="1" opacity="0.38" fill="none">
          <Path d="M0 14L198 88" />
          <Path d="M142 0L238 88" />
          <Path d="M390 0L238 88" />
        </G>
      </Svg>
    </View>
  );
};

interface ChapterFamilyArtworkProps extends BaseArtProps {
  familyId: FamilyId;
  /** 'header' = 126 dp para capítulo; 'vignette' = 58 dp para búsqueda y ficha */
  variant?: 'header' | 'vignette';
  height?: number;
}

/**
 * Ocho composiciones distintas de la colección «Taller de luz», una por cada
 * familia cromática. Usadas como encabezado de capítulo ('header') o como
 * viñeta compacta en Búsqueda vacía y Ficha diagnóstica ('vignette').
 * Nunca se colocan detrás de texto clínico.
 */
export const ChapterFamilyArtwork: React.FC<ChapterFamilyArtworkProps> = ({
  familyId,
  palette,
  variant = 'header',
  height,
}) => {
  const family = getFamilyById(familyId);
  const colors = getFamilySlice(family, palette.mode);
  const resolvedHeight = height ?? (variant === 'vignette' ? 58 : 126);
  const isVignette = variant === 'vignette';
  const vbH = isVignette ? 64 : 130;

  return (
    <View
      style={[
        styles.frame,
        {
          height: resolvedHeight,
          backgroundColor: colors.soft,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 390 ${vbH}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect width="390" height={vbH} fill={colors.soft} />

        {familyId === 'cobalto' && (
          <G>
            <Polygon points={`0,${vbH} 0,${vbH * 0.25} 128,0 186,${vbH}`} fill={colors.accent} fillOpacity="0.88" />
            <Polygon points={`128,0 390,${vbH * 0.22} 390,${vbH} 186,${vbH}`} fill={palette.artSand} fillOpacity="0.9" />
            <Circle cx={isVignette ? 318 : 300} cy={isVignette ? 24 : 44} r={isVignette ? 12 : 21} fill={palette.artSun} />
            <Circle cx={isVignette ? 270 : 254} cy={isVignette ? 34 : vbH * 0.72} r={isVignette ? 15 : 26} fill={palette.artSkyLight} stroke={palette.artLine} strokeWidth="1.2" />
            <Path d={`M0 ${vbH * 0.25}L186 ${vbH}`} stroke={palette.artLine} strokeWidth="1.1" opacity="0.42" />
          </G>
        )}

        {familyId === 'teal' && (
          <G>
            <Polygon points={`0,0 156,0 120,${vbH} 0,${vbH}`} fill={palette.artSand} fillOpacity="0.86" />
            <Polygon points={`120,${vbH} 156,0 326,0 264,${vbH}`} fill={colors.accent} fillOpacity="0.86" />
            <Polygon points={`264,${vbH} 326,0 390,0 390,${vbH}`} fill={palette.artSky} fillOpacity="0.84" />
            <Rect x={isVignette ? 298 : 282} y={isVignette ? 19 : 36} width={isVignette ? 24 : 38} height={isVignette ? 24 : 38} rx="4" fill={palette.artSkyLight} stroke={palette.artLine} strokeWidth="1.3" />
            <Circle cx={isVignette ? 82 : 94} cy={isVignette ? 28 : 38} r={isVignette ? 11 : 17} fill={palette.artSun} />
            <Path d={`M156 0L264 ${vbH}M326 0L120 ${vbH}`} stroke={palette.artLine} strokeWidth="1" opacity="0.4" />
          </G>
        )}

        {familyId === 'indigo' && (
          <G>
            <Polygon points={`0,${vbH} 0,${vbH * 0.3} 166,0 218,${vbH}`} fill={colors.accent} fillOpacity="0.9" />
            <Polygon points={`166,0 390,0 390,${vbH} 218,${vbH}`} fill={palette.artSky} fillOpacity="0.85" />
            <Polygon points={`110,${vbH} 230,${vbH * 0.12} 314,${vbH}`} fill={palette.artSand} fillOpacity="0.72" />
            <Circle cx={isVignette ? 328 : 316} cy={isVignette ? 24 : 36} r={isVignette ? 10 : 16} fill={palette.artSun} />
            <Path d={`M${isVignette ? 250 : 238} ${vbH}V${vbH * 0.42}A15 15 0 0 1 ${isVignette ? 280 : 268} ${vbH * 0.42}V${vbH}Z`} fill={palette.artSkyLight} stroke={palette.artLine} strokeWidth="1.3" />
            <Path d={`M0 ${vbH * 0.3}L218 ${vbH}M166 0L314 ${vbH}`} stroke={palette.artLine} strokeWidth="1" opacity="0.4" />
          </G>
        )}

        {familyId === 'cielo' && (
          <G>
            <Polygon points={`0,0 218,0 162,${vbH} 0,${vbH}`} fill={colors.accent} fillOpacity="0.85" />
            <Polygon points={`218,0 390,0 390,${vbH} 162,${vbH}`} fill={palette.artSkyLight} fillOpacity="0.95" />
            <Polygon points={isVignette ? '262,32 302,12 342,32 302,52' : `254,${vbH * 0.5} 302,${vbH * 0.08} 350,${vbH * 0.5} 302,${vbH * 0.92}`} fill={palette.artSand} stroke={palette.artLine} strokeWidth="1.2" />
            <Circle cx={302} cy={vbH * 0.5} r={isVignette ? 8 : 13} fill={palette.artSun} />
            <Polygon points={`62,${vbH} 162,${vbH} 126,${vbH * 0.28}`} fill={palette.artSky} fillOpacity="0.62" />
            <Path d={`M0 ${vbH * 0.65}L218 0M162 ${vbH}L390 0`} stroke={palette.artLine} strokeWidth="1" opacity="0.38" />
          </G>
        )}

        {familyId === 'coral' && (
          <G>
            <Polygon points={`0,${vbH} 0,0 184,${vbH * 0.14} 234,${vbH}`} fill={palette.artSand} fillOpacity="0.9" />
            <Polygon points={`184,${vbH * 0.14} 390,0 390,${vbH} 234,${vbH}`} fill={colors.accent} fillOpacity="0.88" />
            <Path d={`M100 ${vbH}A58 ${isVignette ? 34 : 58} 0 0 1 216 ${vbH}Z`} fill={palette.artSky} fillOpacity="0.85" stroke={palette.artLine} strokeWidth="1.2" />
            <Circle cx={isVignette ? 320 : 310} cy={isVignette ? 26 : 42} r={isVignette ? 12 : 19} fill={palette.artSun} />
            <Path d={`M184 ${vbH * 0.14}L234 ${vbH}M0 0L234 ${vbH}`} stroke={palette.artLine} strokeWidth="1" opacity="0.4" />
          </G>
        )}

        {familyId === 'ocre' && (
          <G>
            <Polygon points={`0,0 144,0 202,${vbH} 0,${vbH}`} fill={colors.accent} fillOpacity="0.85" />
            <Polygon points={`144,0 390,0 390,${vbH * 0.56} 202,${vbH}`} fill={palette.artSand} fillOpacity="0.92" />
            <Polygon points={`202,${vbH} 390,${vbH * 0.56} 390,${vbH}`} fill={palette.artSky} fillOpacity="0.85" />
            <Polygon points={isVignette ? '268,12 300,12 316,32 300,52 268,52 252,32' : `266,${vbH * 0.16} 302,${vbH * 0.16} 320,${vbH * 0.5} 302,${vbH * 0.84} 266,${vbH * 0.84} 248,${vbH * 0.5}`} fill={palette.artSkyLight} stroke={palette.artLine} strokeWidth="1.2" />
            <Circle cx={isVignette ? 114 : 112} cy={isVignette ? 26 : 40} r={isVignette ? 11 : 17} fill={palette.artSun} />
            <Path d={`M144 0L202 ${vbH}M390 ${vbH * 0.56}L0 ${vbH}`} stroke={palette.artLine} strokeWidth="1" opacity="0.4" />
          </G>
        )}

        {familyId === 'magenta' && (
          <G>
            <Polygon points={`0,${vbH} 0,0 248,0 154,${vbH}`} fill={palette.artSky} fillOpacity="0.8" />
            <Polygon points={`248,0 390,0 390,${vbH} 154,${vbH}`} fill={colors.accent} fillOpacity="0.88" />
            <Polygon points={`64,${vbH} 166,${vbH * 0.22} 252,${vbH}`} fill={palette.artSand} fillOpacity="0.86" />
            <Path
              d={`M314 ${isVignette ? 12 : 20} Q318 ${isVignette ? 28 : 48} ${isVignette ? 334 : 344} ${isVignette ? 32 : 52} Q318 ${isVignette ? 36 : 56} 314 ${isVignette ? 52 : 84} Q310 ${isVignette ? 36 : 56} ${isVignette ? 294 : 284} ${isVignette ? 32 : 52} Q310 ${isVignette ? 28 : 48} 314 ${isVignette ? 12 : 20} Z`}
              fill={palette.artSun}
              stroke={palette.artLine}
              strokeWidth="1.1"
            />
            <Path d={`M248 0L154 ${vbH}M0 0L252 ${vbH}`} stroke={palette.artLine} strokeWidth="1" opacity="0.38" />
          </G>
        )}

        {familyId === 'salvia' && (
          <G>
            <Polygon points={`0,${vbH} 0,${vbH * 0.2} 142,0 194,${vbH}`} fill={colors.accent} fillOpacity="0.88" />
            <Polygon points={`142,0 390,${vbH * 0.16} 390,${vbH} 194,${vbH}`} fill={palette.artSand} fillOpacity="0.88" />
            <Polygon points={`226,${vbH} 296,${vbH * 0.18} 352,${vbH * 0.56} 336,${vbH}`} fill={palette.artSky} fillOpacity="0.88" stroke={palette.artLine} strokeWidth="1.2" />
            <G fill={palette.background} stroke={palette.artLine} strokeWidth="1.1">
              <Rect x="164" y={vbH - 18} width="22" height="6" />
              <Rect x="176" y={vbH - 24} width="22" height="6" />
            </G>
            <Circle cx={isVignette ? 344 : 338} cy={isVignette ? 24 : 34} r={isVignette ? 10 : 16} fill={palette.artSun} />
          </G>
        )}
      </Svg>
    </View>
  );
};

interface EmptyStateArtworkProps extends BaseArtProps {
  variant: 'search' | 'bookmarks' | 'recent';
}

export const EmptyStateArtwork: React.FC<EmptyStateArtworkProps> = ({
  palette,
  variant,
}) => {
  const familyId: FamilyId =
    variant === 'bookmarks' ? 'indigo' : variant === 'recent' ? 'teal' : 'cobalto';
  const colors = getFamilySlice(getFamilyById(familyId), palette.mode);

  return (
    <View
      style={styles.emptyWrap}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="196" height="136" viewBox="0 0 196 136">
        <Rect width="196" height="136" rx="18" fill={colors.soft} />
        <Polygon points="0,136 0,58 76,22 106,136" fill={colors.accent} fillOpacity="0.85" />
        <Polygon points="76,22 196,50 196,136 106,136" fill={palette.artSand} fillOpacity="0.92" />
        <Circle cx="152" cy="42" r="14" fill={palette.artSun} />
        {variant === 'search' && (
          <G>
            <Circle cx="118" cy="84" r="18" fill={palette.artSkyLight} stroke={palette.artLine} strokeWidth="1.6" />
            <Path d="M131 97L146 112" stroke={palette.artLine} strokeWidth="2.2" strokeLinecap="round" />
          </G>
        )}
        {variant === 'bookmarks' && (
          <Path
            d="M126 128V74A14 14 0 0 1 154 74V128Z"
            fill={palette.artSkyLight}
            stroke={palette.artLine}
            strokeWidth="1.6"
          />
        )}
        {variant === 'recent' && (
          <G fill={palette.background} stroke={palette.artLine} strokeWidth="1.4">
            <Rect x="96" y="106" width="26" height="9" />
            <Rect x="114" y="97" width="26" height="9" />
            <Rect x="132" y="88" width="26" height="9" />
          </G>
        )}
        <Path d="M0 58L106 136" stroke={palette.artLine} strokeWidth="1.1" opacity="0.4" />
      </Svg>
    </View>
  );
};

/**
 * Pantalla de carga / splash serena mientras terminan de cargar las fuentes offline.
 * Reproduce el emblema «Portal de luz» diseñado en Canva.
 */
export const SplashArtwork: React.FC<BaseArtProps> = ({ palette }) => {
  const cobalto = getFamilySlice(getFamilyById('cobalto'), palette.mode);
  const teal = getFamilySlice(getFamilyById('teal'), palette.mode);
  const coral = getFamilySlice(getFamilyById('coral'), palette.mode);

  return (
    <View
      style={[
        styles.splashContainer,
        { backgroundColor: palette.background },
      ]}
    >
      <View
        style={[
          styles.splashIconFrame,
          { borderColor: palette.border, backgroundColor: palette.surface },
        ]}
      >
        <Svg width="104" height="104" viewBox="0 0 100 100">
          <Rect width="100" height="100" fill={palette.surface} />
          {/* Prisma arquitectónico izquierdo (cobalto) y derecho (teal) */}
          <Polygon points="24,25 42,17 42,76 24,76" fill={cobalto.accent} />
          <Polygon points="58,17 76,25 76,76 58,76" fill={teal.accent} />
          <Polygon points="42,17 58,17 58,42 42,42" fill={cobalto.accent} fillOpacity="0.85" />
          {/* Facetas laterales arena y coral */}
          <Polygon points="37,35 37,76 19,82" fill={palette.artSand} />
          <Polygon points="63,35 81,82 63,76" fill={coral.accent} />
          {/* Base facetada */}
          <Polygon points="19,82 60,82 34,90" fill={coral.accent} fillOpacity="0.9" />
          <Polygon points="60,82 81,82 68,90 34,90" fill={cobalto.accent} />
          {/* Arco central luminoso con tres peldaños */}
          <Path d="M37 78V45A13 13 0 0 1 63 45V78Z" fill={palette.artSkyLight} />
          <Rect x="44" y="63" width="12" height="2.8" fill={palette.surface} />
          <Rect x="42" y="68" width="16" height="2.8" fill={palette.surface} />
          <Rect x="40" y="73" width="20" height="2.8" fill={palette.surface} />
          {/* Disco solar coronando el umbral */}
          <Circle cx="50" cy="21" r="11.5" fill={palette.artSun} />
        </Svg>
      </View>
      <View style={styles.splashTextWrap}>
        <Svg width="210" height="36" viewBox="0 0 210 36">
          <Rect x="78" y="16" width="54" height="3" rx="1.5" fill={cobalto.accent} opacity="0.5" />
        </Svg>
      </View>
    </View>
  );
};

/** Emblema compacto «Portal de luz» para la cabecera superior (34x34) */
export const BrandMark: React.FC<BaseArtProps & { size?: number }> = ({
  palette,
  size = 34,
}) => {
  const cobalto = getFamilySlice(getFamilyById('cobalto'), palette.mode);
  const teal = getFamilySlice(getFamilyById('teal'), palette.mode);
  const coral = getFamilySlice(getFamilyById('coral'), palette.mode);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: palette.border,
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect width="100" height="100" fill={palette.surface} />
        <Polygon points="20,24 42,15 42,78 20,78" fill={cobalto.accent} />
        <Polygon points="58,15 80,24 80,78 58,78" fill={teal.accent} />
        <Polygon points="35,34 35,78 15,85" fill={palette.artSand} />
        <Polygon points="65,34 85,85 65,78" fill={coral.accent} />
        <Polygon points="15,85 58,85 32,93" fill={coral.accent} />
        <Polygon points="58,85 85,85 70,93 32,93" fill={cobalto.accent} />
        <Path d="M35 80V45A15 15 0 0 1 65 45V80Z" fill={palette.artSkyLight} />
        <Rect x="42" y="67" width="16" height="3.5" fill={palette.surface} />
        <Rect x="39" y="73.5" width="22" height="3.5" fill={palette.surface} />
        <Circle cx="50" cy="20" r="12.5" fill={palette.artSun} />
      </Svg>
    </View>
  );
};

// Reexport helper type guard to keep unused imports clean
export const SPLASH_TITLE_FONT = FONT_KEYS.display;

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    overflow: 'hidden',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  splashIconFrame: {
    width: 104,
    height: 104,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
  },
  splashTextWrap: {
    marginTop: 8,
    alignItems: 'center',
  },
});
