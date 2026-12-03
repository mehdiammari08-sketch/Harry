export type VideoChapterId =
  | 'atelier_360'
  | 'beurre_karite'
  | 'huile_coco'
  | 'vitamine_e'
  | 'cire_abeille'
  | 'coulage_maroc'
  | 'vue_eclatee';

export type CameraPreset =
  | 'orbit_hero'
  | 'beaker_macro'
  | 'pour_close'
  | 'pipette_macro'
  | 'jar_molding'
  | 'exploded_stack'
  | 'top_label';

export type FocusIngredient = 'all' | 'karite' | 'coco' | 'vitamine_e' | 'cire';

export interface VideoShot {
  chapterId: VideoChapterId;
  cameraPreset: CameraPreset;
  durationSec: number;
  subtitle: string;
  telemetryTag: string;
}

export interface VideoDirectorResponse {
  videoTitle: string;
  visualNote: string;
  playbackSpeed: number;
  shots: VideoShot[];
}

export interface FabricationChapter {
  id: VideoChapterId;
  shortLabel: string;
  title: string;
  cameraPreset: CameraPreset;
  focusIngredient: FocusIngredient;
  durationSec: number;
  visualNote: string;
  shots: VideoShot[];
}
