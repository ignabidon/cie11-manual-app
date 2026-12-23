export type EntityKind = 'chapter' | 'block' | 'window' | 'category';

export interface EntitySummary {
  /** Posición en el árbol de la versión incluida; no es estable entre versiones de la OMS */
  id: number;
  /** Los bloques y ventanas no tienen código propio */
  code: string | null;
  codeRange: string | null;
  kind: EntityKind;
  /** 01..26, V o X */
  chapter: string;
  title: string;
  hasChildren: boolean;
}

export interface EntityReference {
  label: string;
  /** Nulo cuando la OMS no enlaza la referencia con una entidad del MMS */
  id: number | null;
}

export type MultipleValues = 'AllowAlways' | 'NotAllowed' | 'AllowedExceptFromSameBlock';

export interface PostcoordinationAxis {
  axis: string;
  required: boolean;
  multiple: MultipleValues;
  /** Raíces de los valores admitidos: también valen sus descendientes */
  values: number[];
}

export interface Entity extends EntitySummary {
  definition: string | null;
  longDefinition: string | null;
  codingNote: string | null;
  inclusions: string[];
  exclusions: EntityReference[];
  /** Entidades relacionadas que se codifican en otra parte de la clasificación */
  elsewhere: EntityReference[];
  indexTerms: string[];
  axes: PostcoordinationAxis[];
  uri: string;
  parent: EntitySummary | null;
}

export interface AxisOption extends EntitySummary {
  parentId: number | null;
}

export interface SelectedValue extends AxisOption {
  axis: string;
}

export interface RecentConsultation {
  code: string;
  title: string;
  chapterNumber: string;
  timestamp: string;
}
