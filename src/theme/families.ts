import { ThemeMode } from './colors';

export type FamilyId =
  | 'cobalto'
  | 'teal'
  | 'indigo'
  | 'cielo'
  | 'coral'
  | 'ocre'
  | 'magenta'
  | 'salvia';

export type FamilyShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'arch'
  | 'hexagon'
  | 'star4'
  | 'pentagon';

export interface FamilyPaletteSlice {
  /** Color principal de la familia (texto, icono, borde de acento >= 5.5:1) */
  accent: string;
  /** Superficie suavemente tintada para códigos, insignias y tarjetas */
  soft: string;
  /** Borde sutil tintado con la familia */
  border: string;
  /** Color de texto sobre fondo sólido `accent` */
  onAccent: string;
}

export interface ColorFamily {
  id: FamilyId;
  name: string;
  domain: string;
  shape: FamilyShape;
  shapeLabel: string;
  chapters: string[];
  light: FamilyPaletteSlice;
  dark: FamilyPaletteSlice;
}

/**
 * Ocho familias cromáticas para agrupar los 28 capítulos oficiales del CIE-11.
 * Cada familia combina color + forma geométrica + nombre + número de capítulo
 * para garantizar legibilidad e identificación sin depender solo del color.
 * Todos los pares superan ampliamente WCAG AA (>= 5.5:1).
 */
export const COLOR_FAMILIES: ColorFamily[] = [
  {
    id: 'cobalto',
    name: 'Cobalto',
    domain: 'Defensa y sangre',
    shape: 'circle',
    shapeLabel: 'círculo',
    chapters: ['01', '03', '04'],
    light: { accent: '#24508A', soft: '#EBF1FA', border: '#C5D6F0', onAccent: '#FFFFFF' },
    dark: { accent: '#94BAF5', soft: '#1E2A3D', border: '#324869', onAccent: '#12161C' },
  },
  {
    id: 'teal',
    name: 'Verde azulado',
    domain: 'Metabolismo y balance',
    shape: 'square',
    shapeLabel: 'cuadrado',
    chapters: ['05', '13', '16'],
    light: { accent: '#13655F', soft: '#E6F4F2', border: '#B8DFDA', onAccent: '#FFFFFF' },
    dark: { accent: '#6FD0C6', soft: '#192E2F', border: '#2B5253', onAccent: '#12161C' },
  },
  {
    id: 'indigo',
    name: 'Índigo',
    domain: 'Mente y sistema nervioso',
    shape: 'triangle',
    shapeLabel: 'triángulo',
    chapters: ['06', '07', '08'],
    light: { accent: '#52418C', soft: '#EFEBF9', border: '#CEC4EE', onAccent: '#FFFFFF' },
    dark: { accent: '#BEB0F4', soft: '#26223B', border: '#443C6B', onAccent: '#12161C' },
  },
  {
    id: 'cielo',
    name: 'Cielo',
    domain: 'Sentidos y observación',
    shape: 'diamond',
    shapeLabel: 'rombo',
    chapters: ['09', '10', '21'],
    light: { accent: '#196185', soft: '#E7F2F8', border: '#BDDCEE', onAccent: '#FFFFFF' },
    dark: { accent: '#7CC4E8', soft: '#1A2B38', border: '#2E4D63', onAccent: '#12161C' },
  },
  {
    id: 'coral',
    name: 'Coral',
    domain: 'Flujo y células',
    shape: 'arch',
    shapeLabel: 'semicírculo',
    chapters: ['02', '11', '12'],
    light: { accent: '#A33F2A', soft: '#FAECE8', border: '#ECC6BD', onAccent: '#FFFFFF' },
    dark: { accent: '#F4A692', soft: '#342220', border: '#5E3B36', onAccent: '#12161C' },
  },
  {
    id: 'ocre',
    name: 'Ocre',
    domain: 'Cuerpo y entorno',
    shape: 'hexagon',
    shapeLabel: 'hexágono',
    chapters: ['14', '15', '22', '23'],
    light: { accent: '#7D510B', soft: '#F8F0E0', border: '#E5CFA3', onAccent: '#FFFFFF' },
    dark: { accent: '#E6B85C', soft: '#302819', border: '#574729', onAccent: '#12161C' },
  },
  {
    id: 'magenta',
    name: 'Magenta',
    domain: 'Origen y vida',
    shape: 'star4',
    shapeLabel: 'estrella de cuatro puntas',
    chapters: ['17', '18', '19', '20'],
    light: { accent: '#8F335E', soft: '#F8EBF1', border: '#E7C2D3', onAccent: '#FFFFFF' },
    dark: { accent: '#F0A4C8', soft: '#33202C', border: '#5C374E', onAccent: '#12161C' },
  },
  {
    id: 'salvia',
    name: 'Salvia',
    domain: 'Contexto y complementos',
    shape: 'pentagon',
    shapeLabel: 'pentágono',
    chapters: ['24', '25', '26', 'V', 'X'],
    light: { accent: '#376634', soft: '#EAF3E9', border: '#C1DBC0', onAccent: '#FFFFFF' },
    dark: { accent: '#9FD39A', soft: '#1E2D20', border: '#355238', onAccent: '#12161C' },
  },
];

const CHAPTER_TO_FAMILY: Record<string, ColorFamily> = {};
for (const family of COLOR_FAMILIES) {
  for (const ch of family.chapters) {
    CHAPTER_TO_FAMILY[ch.toUpperCase()] = family;
  }
}

export function getFamilyById(familyId: FamilyId): ColorFamily {
  return COLOR_FAMILIES.find((f) => f.id === familyId) ?? COLOR_FAMILIES[0];
}

export function getFamilyForChapter(chapterNumber: string): ColorFamily {
  const key = chapterNumber.trim().toUpperCase();
  return CHAPTER_TO_FAMILY[key] ?? COLOR_FAMILIES[0];
}

export function getFamilySlice(family: ColorFamily, mode: ThemeMode): FamilyPaletteSlice {
  return mode === 'dark' ? family.dark : family.light;
}

export function getChapterFamilyColors(
  chapterNumber: string,
  mode: ThemeMode
): { family: ColorFamily; colors: FamilyPaletteSlice } {
  const family = getFamilyForChapter(chapterNumber);
  return {
    family,
    colors: getFamilySlice(family, mode),
  };
}
