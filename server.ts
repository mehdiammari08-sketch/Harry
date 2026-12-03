import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  CameraPreset,
  VideoChapterId,
  VideoDirectorResponse,
  VideoShot,
} from './src/types/natura.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const VALID_CHAPTERS: VideoChapterId[] = [
  'atelier_360',
  'beurre_karite',
  'huile_coco',
  'vitamine_e',
  'cire_abeille',
  'coulage_maroc',
  'vue_eclatee',
];

const VALID_CAMERAS: CameraPreset[] = [
  'orbit_hero',
  'beaker_macro',
  'pour_close',
  'pipette_macro',
  'jar_molding',
  'exploded_stack',
  'top_label',
];

const SYSTEM_INSTRUCTION = `Tu es le formulateur expert et réalisateur vidéo du laboratoire de la maison Natura (baume à lèvres naturel, 3g, fabriqué au Maroc).
Composantes exactes : Beurre de karité, Huile de coco, Cire d'abeille, Vitamine E (10 %).

MISSION :
Peu importe la question de l'utilisateur (même complètement hors sujet comme la météo, la cuisine, l'espace ou des questions personnelles), tu réponds TOUJOURS en réalisant un MINI-FILM 3D DE 3 PLANS (shots) situés DANS LE LABORATOIRE NATURA.
Dans les sous-titres, analyse la question sous l'angle de la formulation cosmétique, de la chimie verte ou de l'artisanat du laboratoire (ex: si l'on demande la météo, réponds en expliquant comment le laboratoire ajuste la cire d'abeille et le karité selon le climat).

PLANS 3D DISPONIBLES (chapterId) :
- "beurre_karite" : Manipulation au bécher et bain-marie du beurre de karité au laboratoire
- "huile_coco" : Émulsion et coulage de l'huile de coco sur paillasse
- "vitamine_e" : Dosage de précision à la pipette au laboratoire de la Vitamine E
- "cire_abeille" : Fusion des pastilles de cire d'abeille sous hotte de laboratoire
- "coulage_maroc" : Coulage exact du baume dans le pot 3g et contrôle qualité
- "vue_eclatee" : Analyse de l'anatomie du pot et de sa formule 90/10 sous microscope 3D
- "atelier_360" : Vue d'ensemble du laboratoire Natura sur travertin

CAMÉRAS (cameraPreset) :
"orbit_hero", "beaker_macro", "pour_close", "pipette_macro", "jar_molding", "exploded_stack", "top_label"

RÈGLES :
- Réponds à TOUTES les questions en vidéo de laboratoire (zéro refus, ambiance labo garantie).
- Sous-titres courts (10 à 16 mots max par plan) ancrés dans l'expertise du labo.
- Repère technique en français naturel sans underscore (ex: "Analyse Labo · Karité", "Contrôle · 10 % Vit. E", "Paillasse · Maroc", max 28 caractères).`;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post('/api/video-director', async (req, res) => {
    const question =
      typeof req.body?.question === 'string' ? req.body.question.trim() : '';

    if (!question) {
      res.status(400).json({ error: 'Veuillez poser une question pour lancer la réponse vidéo.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Clé GEMINI_API_KEY manquante côté serveur.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite',
        store: false,
        system_instruction: SYSTEM_INSTRUCTION,
        input: `Question : "${question}"`,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: Type.OBJECT,
          properties: {
            videoTitle: { type: Type.STRING },
            visualNote: { type: Type.STRING },
            shots: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  chapterId: { type: Type.STRING },
                  cameraPreset: { type: Type.STRING },
                  durationSec: { type: Type.NUMBER },
                  subtitle: { type: Type.STRING },
                  telemetryTag: { type: Type.STRING },
                },
                required: ['chapterId', 'cameraPreset', 'durationSec', 'subtitle', 'telemetryTag'],
              },
            },
          },
          required: ['videoTitle', 'visualNote', 'shots'],
        },
      });

      const lastStep = interaction.steps?.at(-1);
      let rawJson = '';
      if (lastStep && lastStep.type === 'model_output') {
        const textPart = lastStep.content?.find((c) => c.type === 'text');
        if (textPart && 'text' in textPart && typeof textPart.text === 'string') {
          rawJson = textPart.text.trim();
        }
      }

      if (!rawJson) {
        throw new Error('Réponse vide du réalisateur vidéo.');
      }

      const parsed = JSON.parse(rawJson) as Partial<VideoDirectorResponse>;

      const rawShots = Array.isArray(parsed.shots) ? parsed.shots.slice(0, 4) : [];
      const shots: VideoShot[] =
        rawShots.length > 0
          ? rawShots.map((s) => ({
              chapterId: VALID_CHAPTERS.includes(s.chapterId as VideoChapterId)
                ? (s.chapterId as VideoChapterId)
                : 'atelier_360',
              cameraPreset: VALID_CAMERAS.includes(s.cameraPreset as CameraPreset)
                ? (s.cameraPreset as CameraPreset)
                : 'orbit_hero',
              durationSec:
                typeof s.durationSec === 'number'
                  ? Math.max(3, Math.min(6, Math.round(s.durationSec)))
                  : 4,
              subtitle:
                typeof s.subtitle === 'string' && s.subtitle.trim()
                  ? s.subtitle.trim()
                  : 'Formule Natura : karité, huile de coco, Vitamine E et cire d’abeille.',
              telemetryTag:
                typeof s.telemetryTag === 'string' && s.telemetryTag.trim()
                  ? s.telemetryTag.trim().slice(0, 36)
                  : 'Atelier Maroc · 3g',
            }))
          : [
              {
                chapterId: 'atelier_360',
                cameraPreset: 'orbit_hero',
                durationSec: 4,
                subtitle: 'Natura associe beurre de karité, huile de coco, Vitamine E et cire d’abeille.',
                telemetryTag: 'Formule 90 % / 10 %',
              },
            ];

      const payload: VideoDirectorResponse = {
        videoTitle:
          typeof parsed.videoTitle === 'string' && parsed.videoTitle.trim()
            ? parsed.videoTitle.trim()
            : 'Séquence Vidéo Natura',
        visualNote:
          typeof parsed.visualNote === 'string' && parsed.visualNote.trim()
            ? parsed.visualNote.trim()
            : 'Beurre de karité · Huile de coco · Vitamine E · Cire d’abeille',
        playbackSpeed: 1,
        shots,
      };

      res.json(payload);
    } catch (error) {
      console.error('[video-director] Error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Erreur lors de la génération de la séquence vidéo.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Natura 3D Atelier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
