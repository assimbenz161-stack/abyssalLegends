import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GLOBAL_DEFAULT_SETTINGS_FILE = path.resolve(
  __dirname,
  '.data',
  'global-default-settings.json'
);
const GLOBAL_DEFAULT_GAME_FILE = path.resolve(
  __dirname,
  '.data',
  'global-default-game.json'
);

function isValidSettingsPayload(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 || entries.length > 256) return false;
  for (const [key, val] of entries) {
    if (!key || key.length > 64) return false;
    if (
      typeof val === 'string' ||
      typeof val === 'number' ||
      typeof val === 'boolean' ||
      val === null ||
      val === undefined
    ) {
      continue;
    }
    if (Array.isArray(val)) {
      if (val.length > 100) return false;
      continue;
    }
    if (val && typeof val === 'object') {
      // Allow deep nested objects like heroConfig and heroProfilesByCardId
      continue;
    }
    return false;
  }
  return true;
}

function isValidGameBackupPayload(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (obj.cards !== undefined && !Array.isArray(obj.cards)) return false;
  if (obj.settings !== undefined && (typeof obj.settings !== 'object' || Array.isArray(obj.settings))) return false;
  if (obj.battleDecks !== undefined && (typeof obj.battleDecks !== 'object' || Array.isArray(obj.battleDecks))) return false;
  if (obj.chosenHeroIds !== undefined && !Array.isArray(obj.chosenHeroIds)) return false;
  return true;
}

function getAiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/global-default-settings', async (_req, res) => {
    try {
      const raw = await fs.readFile(GLOBAL_DEFAULT_SETTINGS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!isValidSettingsPayload(parsed)) {
        res.json({ settings: null });
        return;
      }
      res.json({ settings: parsed });
    } catch {
      res.json({ settings: null });
    }
  });

  app.post('/api/global-default-settings', async (req, res) => {
    try {
      const body = req.body as { settings?: unknown } | null;
      const candidate = body?.settings;
      if (!isValidSettingsPayload(candidate)) {
        res.status(400).json({ error: 'Invalid settings payload.' });
        return;
      }
      const serialized = JSON.stringify(candidate, null, 2);
      if (serialized.length > 524288) {
        res.status(400).json({ error: 'Settings payload exceeds allowed size.' });
        return;
      }
      await fs.mkdir(path.dirname(GLOBAL_DEFAULT_SETTINGS_FILE), { recursive: true });
      await fs.writeFile(GLOBAL_DEFAULT_SETTINGS_FILE, serialized, 'utf8');
      res.json({ ok: true, settings: candidate });
    } catch {
      res.status(500).json({ error: 'Failed to save global default settings.' });
    }
  });

  app.get('/api/global-default-game', async (_req, res) => {
    try {
      const raw = await fs.readFile(GLOBAL_DEFAULT_GAME_FILE, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!isValidGameBackupPayload(parsed)) {
        res.json({ game: null });
        return;
      }
      res.json({ game: parsed });
    } catch {
      res.json({ game: null });
    }
  });

  app.post('/api/global-default-game', async (req, res) => {
    try {
      const body = req.body as { game?: unknown } | null;
      const candidate = body?.game;
      if (!isValidGameBackupPayload(candidate)) {
        res.status(400).json({ error: 'Invalid full game backup payload.' });
        return;
      }
      const serialized = JSON.stringify(candidate, null, 2);
      if (serialized.length > 15728640) {
        res.status(400).json({ error: 'Game backup payload exceeds allowed size.' });
        return;
      }
      await fs.mkdir(path.dirname(GLOBAL_DEFAULT_GAME_FILE), { recursive: true });
      await fs.writeFile(GLOBAL_DEFAULT_GAME_FILE, serialized, 'utf8');
      res.json({ ok: true, savedAt: Date.now() });
    } catch {
      res.status(500).json({ error: 'Failed to save global default game.' });
    }
  });

  app.post('/api/generate-art', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(400).json({
          error:
            'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets or upload custom artwork.',
        });
        return;
      }

      const { prompt, aspectRatio = '1:1' } = req.body as {
        prompt?: string;
        aspectRatio?: string;
      };

      if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({ error: 'A descriptive art prompt is required.' });
        return;
      }

      const allowedRatios = new Set(['1:1', '16:9', '3:4', '4:3', '9:16']);
      const safeRatio = allowedRatios.has(aspectRatio) ? aspectRatio : '1:1';

      const ai = getAiClient(apiKey);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `${prompt.trim()}. AAA dark fantasy digital painting, rich brushwork, dramatic lighting, moody atmosphere, no text, no letters, no watermark, no card border.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: safeRatio as '1:1' | '16:9' | '3:4' | '4:3' | '9:16',
          },
        },
      });

      let imageDataUrl: string | null = null;
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!imageDataUrl) {
        res.status(502).json({
          error: 'The image model did not return an image. Please refine your prompt and try again.',
        });
        return;
      }

      res.json({ imageDataUrl });
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to generate artwork via Gemini Image API.';
      const isQuota =
        rawMessage.includes('429') ||
        rawMessage.includes('RESOURCE_EXHAUSTED') ||
        rawMessage.toLowerCase().includes('quota');
      const isAuth = rawMessage.includes('403') || rawMessage.includes('API_KEY');
      const status = isQuota ? 429 : isAuth ? 403 : 500;
      const friendlyMessage = isQuota
        ? 'Gemini image generation quota is currently unavailable on this key. Bundled painted art and custom image uploads remain active.'
        : rawMessage;
      res.status(status).json({ error: friendlyMessage });
    }
  });

  app.post('/api/generate-text', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(400).json({
          error:
            'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to enable AI card forging.',
        });
        return;
      }

      const { system, prompt } = req.body as { system?: string; prompt?: unknown };
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({ error: 'A prompt is required for AI generation.' });
        return;
      }
      const safeSystem =
        typeof system === 'string' && system.trim().length > 0 ? system.trim() : undefined;

      const ai = getAiClient(apiKey);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt.trim(),
        config: {
          ...(safeSystem ? { systemInstruction: safeSystem } : {}),
          responseMimeType: 'application/json',
          temperature: 0.95,
        },
      });

      const text = response.text ?? '';
      if (!text.trim()) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      res.json({ text });
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to generate text via Gemini API.';
      const isQuota =
        rawMessage.includes('429') ||
        rawMessage.includes('RESOURCE_EXHAUSTED') ||
        rawMessage.toLowerCase().includes('quota');
      const isAuth = rawMessage.includes('403') || rawMessage.includes('API_KEY');
      const status = isQuota ? 429 : isAuth ? 403 : 500;
      const friendlyMessage = isQuota
        ? 'Gemini text generation quota is currently unavailable on this key. Try again shortly or fill the card in manually.'
        : rawMessage;
      res.status(status).json({ error: friendlyMessage });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use('/src/assets', express.static(path.resolve(__dirname, 'src', 'assets')));
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Abyssal Legends server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
