import { FabricationChapter, VideoChapterId } from '../types/natura';

export const FABRICATION_CHAPTERS: FabricationChapter[] = [
  {
    id: 'atelier_360',
    shortLabel: 'Atelier 360°',
    title: 'Natura · Baume à Lèvres Naturel (3g)',
    cameraPreset: 'orbit_hero',
    focusIngredient: 'all',
    durationSec: 15,
    visualNote: 'Beurre de karité · Huile de coco · Vitamine E · Cire d’abeille',
    shots: [
      {
        chapterId: 'atelier_360',
        cameraPreset: 'orbit_hero',
        durationSec: 5,
        subtitle: 'Natura est formulé et coulé en petites séries dans notre atelier au Maroc.',
        telemetryTag: 'Atelier Maroc · Pot 3g',
      },
      {
        chapterId: 'vue_eclatee',
        cameraPreset: 'exploded_stack',
        durationSec: 5,
        subtitle: 'Ses 4 composantes : beurre de karité, huile de coco, Vitamine E et cire d’abeille.',
        telemetryTag: '90 % Naturel · 10 % Vit. E',
      },
      {
        chapterId: 'atelier_360',
        cameraPreset: 'top_label',
        durationSec: 5,
        subtitle: 'Une texture nourrissante et protectrice pensée pour un usage quotidien.',
        telemetryTag: 'Made in Morocco · 3g',
      },
    ],
  },
  {
    id: 'beurre_karite',
    shortLabel: '01 · Karité',
    title: 'Étape 1 · Fonte du Beurre de Karité',
    cameraPreset: 'beaker_macro',
    focusIngredient: 'karite',
    durationSec: 12,
    visualNote: 'Composante 1 / 4 · Nutrition intense & lipides protecteurs',
    shots: [
      {
        chapterId: 'beurre_karite',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Tout commence par le beurre de karité, choisi pour sa richesse en acides gras nourrissants.',
        telemetryTag: 'Phase 1 · Karité brut',
      },
      {
        chapterId: 'beurre_karite',
        cameraPreset: 'pour_close',
        durationSec: 4,
        subtitle: 'Fondu doucement au bain-marie à basse température afin de préserver ses propriétés.',
        telemetryTag: '62 °C · Bain-marie doux',
      },
      {
        chapterId: 'beurre_karite',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Il forme la base onctueuse qui assouplit et réconforte immédiatement les lèvres.',
        telemetryTag: 'Base lipidique veloutée',
      },
    ],
  },
  {
    id: 'huile_coco',
    shortLabel: '02 · Huile de Coco',
    title: 'Étape 2 · Incorporation de l’Huile de Coco',
    cameraPreset: 'pour_close',
    focusIngredient: 'coco',
    durationSec: 12,
    visualNote: 'Composante 2 / 4 · Glisse soyeuse sans film collant',
    shots: [
      {
        chapterId: 'huile_coco',
        cameraPreset: 'pour_close',
        durationSec: 4,
        subtitle: 'L’huile de coco est versée en filet continu dans le beurre de karité tiède.',
        telemetryTag: 'Phase 2 · Huile de coco',
      },
      {
        chapterId: 'huile_coco',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Elle apporte une glisse fluide et légère pour un fini soyeux, jamais collant.',
        telemetryTag: '58 °C · Émulsion fluide',
      },
      {
        chapterId: 'huile_coco',
        cameraPreset: 'pour_close',
        durationSec: 4,
        subtitle: 'Le duo karité et huile de coco adoucit la texture avant l’ajout des actifs.',
        telemetryTag: 'Toucher sec & soyeux',
      },
    ],
  },
  {
    id: 'vitamine_e',
    shortLabel: '03 · Vitamine E',
    title: 'Étape 3 · Infusion de Vitamine E (10 %)',
    cameraPreset: 'pipette_macro',
    focusIngredient: 'vitamine_e',
    durationSec: 12,
    visualNote: 'Composante 3 / 4 · Bouclier antioxydant & stabilité naturelle',
    shots: [
      {
        chapterId: 'vitamine_e',
        cameraPreset: 'pipette_macro',
        durationSec: 4,
        subtitle: 'La Vitamine E (10 %) est dosée avec précision à la pipette dans la base végétale.',
        telemetryTag: 'Phase 3 · Dosage 10 %',
      },
      {
        chapterId: 'vitamine_e',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Son ajout à basse température préserve son pouvoir antioxydant protecteur.',
        telemetryTag: '42 °C · Bouclier antioxydant',
      },
      {
        chapterId: 'vitamine_e',
        cameraPreset: 'pipette_macro',
        durationSec: 4,
        subtitle: 'Elle protège la barrière des lèvres et stabilise naturellement les huiles végétales.',
        telemetryTag: 'Dispersion homogène',
      },
    ],
  },
  {
    id: 'cire_abeille',
    shortLabel: '04 · Cire d’Abeille',
    title: 'Étape 4 · Structure à la Cire d’Abeille',
    cameraPreset: 'beaker_macro',
    focusIngredient: 'cire',
    durationSec: 12,
    visualNote: 'Composante 4 / 4 · Tenue satinée & barrière respirante',
    shots: [
      {
        chapterId: 'cire_abeille',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Les pastilles de cire d’abeille dorée finalisent la texture de la préparation.',
        telemetryTag: 'Phase 4 · Cire d’abeille',
      },
      {
        chapterId: 'cire_abeille',
        cameraPreset: 'pour_close',
        durationSec: 4,
        subtitle: 'La cire donne au baume sa tenue parfaite : ferme dans le pot, fondante sur les lèvres.',
        telemetryTag: '64 °C · Liaison satinée',
      },
      {
        chapterId: 'cire_abeille',
        cameraPreset: 'beaker_macro',
        durationSec: 4,
        subtitle: 'Elle forme un voile protecteur respirant contre le vent, le froid et la sécheresse.',
        telemetryTag: 'Film protecteur souple',
      },
    ],
  },
  {
    id: 'coulage_maroc',
    shortLabel: '05 · Coulage',
    title: 'Étape 5 · Coulage & Conditionnement au Maroc',
    cameraPreset: 'jar_molding',
    focusIngredient: 'all',
    durationSec: 14,
    visualNote: 'Pot 3g translucide · Refroidissement naturel · Étiquette botanique',
    shots: [
      {
        chapterId: 'coulage_maroc',
        cameraPreset: 'jar_molding',
        durationSec: 5,
        subtitle: 'Le baume encore tiède et doré est coulé avec précision dans chaque pot de 3g.',
        telemetryTag: '52 °C · Coulage pot 3g',
      },
      {
        chapterId: 'coulage_maroc',
        cameraPreset: 'orbit_hero',
        durationSec: 5,
        subtitle: 'Un refroidissement lent à température ambiante lui donne sa surface lisse et satinée.',
        telemetryTag: '24 °C · Prise satinée',
      },
      {
        chapterId: 'coulage_maroc',
        cameraPreset: 'top_label',
        durationSec: 4,
        subtitle: 'Le couvercle nervuré scelle la fraîcheur avant la pose de l’étiquette Natura · Made in Morocco.',
        telemetryTag: 'Scellage · Made in Morocco',
      },
    ],
  },
  {
    id: 'vue_eclatee',
    shortLabel: '06 · Éclaté',
    title: 'Anatomie du Pot · 4 Composantes (90 % Naturel / 10 % Vit. E)',
    cameraPreset: 'exploded_stack',
    focusIngredient: 'all',
    durationSec: 12,
    visualNote: 'Beurre de karité · Huile de coco · Vitamine E · Cire d’abeille',
    shots: [
      {
        chapterId: 'vue_eclatee',
        cameraPreset: 'exploded_stack',
        durationSec: 4,
        subtitle: 'Couvercle translucide nervuré : prise en main facile et fermeture hermétique.',
        telemetryTag: 'Couvercle hermétique',
      },
      {
        chapterId: 'vue_eclatee',
        cameraPreset: 'orbit_hero',
        durationSec: 4,
        subtitle: 'Noyau 3g olive-doré : beurre de karité, huile de coco, Vitamine E et cire d’abeille.',
        telemetryTag: 'Formule 90 % / 10 % · 3g',
      },
      {
        chapterId: 'vue_eclatee',
        cameraPreset: 'top_label',
        durationSec: 4,
        subtitle: 'Format compact de poche pensé pour accompagner la routine jour et nuit.',
        telemetryTag: 'Étiquette Natura · Maroc',
      },
    ],
  },
];

export const FOUR_COMPONENTS: Array<{ id: VideoChapterId; label: string }> = [
  { id: 'beurre_karite', label: 'Beurre de karité' },
  { id: 'huile_coco', label: 'Huile de coco' },
  { id: 'vitamine_e', label: 'Vitamine E' },
  { id: 'cire_abeille', label: 'Cire d’abeille' },
];

export const CHAPTER_MAP: Record<VideoChapterId, FabricationChapter> =
  FABRICATION_CHAPTERS.reduce(
    (acc, ch) => {
      acc[ch.id] = ch;
      return acc;
    },
    {} as Record<VideoChapterId, FabricationChapter>,
  );

export const SUGGESTED_QUESTIONS: string[] = [
  'Montre toute la fabrication étape par étape',
  'Comment ajoutez-vous la Vitamine E ?',
  'Pourquoi karité, huile de coco et cire d’abeille ?',
  'Est-ce que la texture colle sur les lèvres ?',
];
