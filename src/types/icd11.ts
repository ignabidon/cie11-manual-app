export type ICD11EntityLevel = 'chapter' | 'block' | 'category' | 'subcategory' | 'extension';

export type DataSourceMode = 'hybrid' | 'offline' | 'who-api';

export interface ICD11Chapter {
  /** Número o identificador oficial del capítulo (01..26, V, X) */
  number: string;
  /** Rango oficial de códigos CIE-11 MMS */
  codeRange: string;
  /** Título oficial en español (OMS CIE-11) */
  title: string;
  /** Título abreviado para navegación móvil */
  shortTitle: string;
  /** Resumen clínico del alcance del capítulo */
  summary: string;
  /** Identificador de entidad en MMS / Foundation de la OMS */
  whoEntityId: string;
  /** Color semántico de acento del capítulo */
  accentColor: string;
  /** Nombre de ícono Ionicons compatible con Expo */
  iconName: string;
}

export interface PostcoordinationOption {
  code: string;
  label: string;
  axis: 'severity' | 'laterality' | 'temporality' | 'manifestation' | 'diagnosisTiming';
  joiner: '&' | '/';
}

export interface ICD11Entity {
  /** Identificador interno o Foundation ID */
  id: string;
  /** Código alfanumérico CIE-11 (ej. 5A11, 6A70.1, BA00) o rango de bloque (ej. 6A70-6A8Z) */
  code: string;
  /** Número del capítulo al que pertenece (01..26, V, X) */
  chapterNumber: string;
  /** Código del padre jerárquico (bloque o categoría) si existe */
  parentCode?: string;
  /** Nivel jerárquico dentro de la clasificación */
  level: ICD11EntityLevel;
  /** Título oficial en español */
  title: string;
  /** Definición clínica oficial CIE-11 */
  definition: string;
  /** Términos de inclusión / diagnósticos comprendidos */
  inclusions: string[];
  /** Exclusiones con referencia cruzada a otros códigos CIE-11 */
  exclusions: Array<{
    label: string;
    /** Ausente cuando la fuente no informa un código al que navegar */
    targetCode?: string;
  }>;
  /** Sinónimos y términos del índice de búsqueda clínica */
  synonyms: string[];
  /** Nota de codificación oficial (reglas de uso, combinación de códigos) */
  codingNote?: string;
  /** Ejes permitidos de postcoordinación para construir clústeres CIE-11 */
  postcoordinationAxes?: Array<'severity' | 'laterality' | 'temporality' | 'manifestation' | 'diagnosisTiming'>;
  /** URI oficial de la Fundación OMS */
  foundationUri: string;
  /** Origen del registro */
  source: 'local' | 'who-api';
  /** Códigos hijos cuando proviene de navegación dinámica */
  childCodes?: string[];
}

export interface SearchMatchInfo {
  entity: ICD11Entity;
  score: number;
  matchedField: 'code' | 'title' | 'synonym' | 'inclusion' | 'definition';
}

export interface WHOApiCredentials {
  /** URL de proxy backend (recomendado en producción móvil/web para no exponer clientSecret) */
  proxyBaseUrl: string;
  /** Client ID oficial de https://icd.who.int/icdapi (uso directo en desarrollo/servidor) */
  clientId: string;
  /** Client Secret oficial de https://icd.who.int/icdapi */
  clientSecret: string;
  /** Versión de lanzamiento MMS (ej. 2024-01, 2025-01 o 2026-01) */
  releaseId: string;
  /** Idioma ISO para cabeceras Accept-Language */
  language: 'es' | 'en';
  /** Modo de operación del repositorio */
  mode: DataSourceMode;
}

export interface RecentConsultation {
  code: string;
  title: string;
  chapterNumber: string;
  timestamp: string;
}

export interface ClusterSelection {
  stemCode: string;
  stemTitle: string;
  extensions: PostcoordinationOption[];
  linkedStemCodes: Array<{ code: string; title: string }>;
}
