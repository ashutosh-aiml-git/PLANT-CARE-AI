import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 11_000_000; // ~8MB decoded image limit

// Fast free-tier model chain with automatic fallback on 503 overload or slow responses
const GEMINI_MODEL_CHAIN = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
] as const;

const MODEL_TIMEOUT_MS = 15_000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: MODEL_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  let lastError: unknown;

  for (const model of GEMINI_MODEL_CHAIN) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const requestPromise = ai.models.generateContent({ ...params, model });
      // Prevent unhandled rejection if timeout triggers before the SDK finishes
      requestPromise.catch(() => {});

      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`TIMEOUT: ${model} exceeded ${MODEL_TIMEOUT_MS}ms`));
        }, MODEL_TIMEOUT_MS);
      });

      return await Promise.race([requestPromise, timeoutPromise]);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);

      // Do not retry other models if the API key itself is missing or invalid
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('403') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API_KEY_INVALID')
      ) {
        throw err;
      }

      console.warn(
        `[server] Model "${model}" unavailable (${msg.slice(0, 120)}). Trying next fallback...`
      );
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  throw lastError;
}

function handleGeminiError(res: Response, err: unknown, fallbackMessage: string) {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage === 'MISSING_API_KEY') {
    return res.status(503).json({
      error:
        'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets (or .env when running locally), or use Demo Simulation Mode.',
      code: 'MISSING_API_KEY',
    });
  }

  if (
    rawMessage.includes('403') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return res.status(403).json({
      error: 'Gemini API key was rejected. Please verify GEMINI_API_KEY in .env.',
      code: 'API_KEY_INVALID',
    });
  }

  if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'Gemini API rate or quota limit reached. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
  }

  if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE') || rawMessage.includes('TIMEOUT')) {
    console.error('[server] Gemini temporarily busy:', rawMessage);
    return res.status(503).json({
      error: 'Gemini servers are briefly busy. Please retry in a few seconds.',
      code: 'MODEL_BUSY',
    });
  }

  console.error('[server] Gemini error:', rawMessage);
  return res.status(502).json({
    error: fallbackMessage,
    code: 'UPSTREAM_ERROR',
  });
}

function sanitizeImageInput(imageBase64: unknown, mimeType: unknown): { data: string; mime: string } | null {
  if (typeof imageBase64 !== 'string' || typeof mimeType !== 'string') {
    return null;
  }
  const cleanMime = mimeType.toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIME.has(cleanMime)) {
    return null;
  }
  const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanData || cleanData.length > MAX_BASE64_LENGTH || !/^[A-Za-z0-9+/=]+$/.test(cleanData)) {
    return null;
  }
  return { data: cleanData, mime: cleanMime };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({
      ok: true,
      aiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/scanner/analyze', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        imageBase64?: unknown;
        mimeType?: unknown;
        hintName?: unknown;
      };

      const image = sanitizeImageInput(body.imageBase64, body.mimeType);
      if (!image) {
        return res.status(400).json({
          error: 'Please provide a valid JPG, PNG, or WebP leaf image under 8 MB.',
        });
      }

      const hintName =
        typeof body.hintName === 'string' ? body.hintName.slice(0, 120).trim() : '';

      const ai = getGeminiClient();
      const prompt = [
        'Analyze this plant photograph as an expert botanist and plant pathologist.',
        hintName ? `User label/filename hint: "${hintName}".` : '',
        'Identify the plant species, evaluate overall leaf vitality (0-100), classify healthStatus as exactly one of "Healthy", "Needs Attention", or "Critical", describe the primary detectedIssue, estimate confidenceScore (0-100), list 2-4 visual symptomsDetected, 2-3 possibleCauses, 3-4 actionable treatmentRecommendations, 2-3 preventionTips, recommendedWateringDays (integer between 2 and 21), and concise recommendedSunlight.',
      ]
        .filter(Boolean)
        .join(' ');

      const response = await generateWithFallback(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType: image.mime, data: image.data } },
            { text: prompt },
          ],
        },
        config: {
          systemInstruction:
            'You are a precise clinical botanist. Be realistic, accurate, and concise. Return strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              plantName: { type: Type.STRING },
              scientificName: { type: Type.STRING },
              healthScore: { type: Type.INTEGER },
              healthStatus: { type: Type.STRING },
              detectedIssue: { type: Type.STRING },
              confidenceScore: { type: Type.INTEGER },
              symptomsDetected: { type: Type.ARRAY, items: { type: Type.STRING } },
              possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
              treatmentRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              preventionTips: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedWateringDays: { type: Type.INTEGER },
              recommendedSunlight: { type: Type.STRING },
            },
            required: [
              'plantName',
              'scientificName',
              'healthScore',
              'healthStatus',
              'detectedIssue',
              'confidenceScore',
              'symptomsDetected',
              'possibleCauses',
              'treatmentRecommendations',
              'preventionTips',
              'recommendedWateringDays',
              'recommendedSunlight',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      const rawStatus = String(parsed.healthStatus || 'Healthy');
      const healthStatus =
        rawStatus === 'Critical' || rawStatus === 'Needs Attention' ? rawStatus : 'Healthy';

      return res.json({
        plantName: String(parsed.plantName || 'Houseplant Specimen'),
        scientificName: String(parsed.scientificName || 'Botanical cultivar'),
        healthScore: Math.max(0, Math.min(100, Number(parsed.healthScore) || 82)),
        healthStatus,
        detectedIssue: String(parsed.detectedIssue || 'Foliar inspection complete'),
        confidenceScore: Math.max(50, Math.min(99, Number(parsed.confidenceScore) || 88)),
        symptomsDetected: Array.isArray(parsed.symptomsDetected)
          ? parsed.symptomsDetected.map(String).slice(0, 5)
          : [],
        possibleCauses: Array.isArray(parsed.possibleCauses)
          ? parsed.possibleCauses.map(String).slice(0, 4)
          : [],
        treatmentRecommendations: Array.isArray(parsed.treatmentRecommendations)
          ? parsed.treatmentRecommendations.map(String).slice(0, 5)
          : [],
        preventionTips: Array.isArray(parsed.preventionTips)
          ? parsed.preventionTips.map(String).slice(0, 4)
          : [],
        recommendedWateringDays: Math.max(
          2,
          Math.min(30, Number(parsed.recommendedWateringDays) || 7)
        ),
        recommendedSunlight: String(parsed.recommendedSunlight || 'Bright indirect light'),
      });
    } catch (err) {
      return handleGeminiError(
        res,
        err,
        'Unable to analyze the plant image right now. Please try again.'
      );
    }
  });

  app.post('/api/doctor/diagnose', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        plantName?: unknown;
        symptoms?: unknown;
        description?: unknown;
        imageBase64?: unknown;
        mimeType?: unknown;
      };

      const plantName =
        typeof body.plantName === 'string' && body.plantName.trim()
          ? body.plantName.trim().slice(0, 120)
          : 'Indoor Specimen';
      const symptoms = Array.isArray(body.symptoms)
        ? body.symptoms.map((s) => String(s).slice(0, 80)).slice(0, 16)
        : [];
      const description =
        typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';

      if (symptoms.length === 0 && !description) {
        return res.status(400).json({
          error: 'Please select at least one symptom or enter a brief description.',
        });
      }

      const image =
        body.imageBase64 && body.mimeType
          ? sanitizeImageInput(body.imageBase64, body.mimeType)
          : null;

      const ai = getGeminiClient();
      const prompt = [
        `Perform a clinical plant symptom triage for "${plantName}".`,
        symptoms.length > 0 ? `Observed symptoms: ${symptoms.join(', ')}.` : '',
        description ? `Gardener notes: "${description}".` : '',
        'Return a concise summaryTitle, severity ("Healthy", "Needs Attention", or "Critical"), 2-3 ranked possibleCauses (each with cause, likelihoodLabel of "High Match" | "Moderate Match" | "Secondary Factor", likelihoodPercent 1-100, and 1-sentence explanation), 3-4 immediateTreatments, 2-3 environmentAdjustments, 2-3 preventiveCare steps, and a suggestedReminder (type of "Watering" | "Fertilizing" | "Repotting" | "Sunlight" | "Pruning", notes, and integer daysFromNow between 1 and 14).',
      ]
        .filter(Boolean)
        .join(' ');

      const parts = image
        ? [{ inlineData: { mimeType: image.mime, data: image.data } }, { text: prompt }]
        : [{ text: prompt }];

      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          systemInstruction:
            'You are an expert indoor plant doctor. Provide practical, accurate horticultural differential diagnoses in strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryTitle: { type: Type.STRING },
              severity: { type: Type.STRING },
              possibleCauses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cause: { type: Type.STRING },
                    likelihoodLabel: { type: Type.STRING },
                    likelihoodPercent: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['cause', 'likelihoodLabel', 'likelihoodPercent', 'explanation'],
                },
              },
              immediateTreatments: { type: Type.ARRAY, items: { type: Type.STRING } },
              environmentAdjustments: { type: Type.ARRAY, items: { type: Type.STRING } },
              preventiveCare: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedReminder: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  notes: { type: Type.STRING },
                  daysFromNow: { type: Type.INTEGER },
                },
                required: ['type', 'notes', 'daysFromNow'],
              },
            },
            required: [
              'summaryTitle',
              'severity',
              'possibleCauses',
              'immediateTreatments',
              'environmentAdjustments',
              'preventiveCare',
              'suggestedReminder',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      const rawSeverity = String(parsed.severity || 'Needs Attention');
      const severity =
        rawSeverity === 'Critical' || rawSeverity === 'Healthy' ? rawSeverity : 'Needs Attention';

      const validReminderTypes = new Set([
        'Watering',
        'Fertilizing',
        'Repotting',
        'Sunlight',
        'Pruning',
      ]);
      const rawRem = (parsed.suggestedReminder || {}) as Record<string, unknown>;
      const remType = validReminderTypes.has(String(rawRem.type))
        ? String(rawRem.type)
        : 'Watering';

      return res.json({
        summaryTitle: String(parsed.summaryTitle || `Care Triage (${plantName})`),
        severity,
        possibleCauses: Array.isArray(parsed.possibleCauses)
          ? parsed.possibleCauses.slice(0, 4).map((c) => {
              const item = (c || {}) as Record<string, unknown>;
              const lbl = String(item.likelihoodLabel || 'Moderate Match');
              return {
                cause: String(item.cause || 'Environmental Stress'),
                likelihoodLabel:
                  lbl === 'High Match' || lbl === 'Secondary Factor' ? lbl : 'Moderate Match',
                likelihoodPercent: Math.max(5, Math.min(99, Number(item.likelihoodPercent) || 70)),
                explanation: String(item.explanation || ''),
              };
            })
          : [],
        immediateTreatments: Array.isArray(parsed.immediateTreatments)
          ? parsed.immediateTreatments.map(String).slice(0, 5)
          : [],
        environmentAdjustments: Array.isArray(parsed.environmentAdjustments)
          ? parsed.environmentAdjustments.map(String).slice(0, 4)
          : [],
        preventiveCare: Array.isArray(parsed.preventiveCare)
          ? parsed.preventiveCare.map(String).slice(0, 4)
          : [],
        suggestedReminder: {
          type: remType,
          notes: String(rawRem.notes || `Follow-up check for ${plantName}`),
          daysFromNow: Math.max(1, Math.min(21, Number(rawRem.daysFromNow) || 3)),
        },
      });
    } catch (err) {
      return handleGeminiError(
        res,
        err,
        'Unable to complete symptom diagnosis right now. Please try again.'
      );
    }
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        prompt?: unknown;
        history?: unknown;
        collectionSummary?: unknown;
      };

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1500) : '';
      if (!prompt) {
        return res.status(400).json({ error: 'Please enter a plant care question.' });
      }

      const history = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .map((m) => {
              const msg = (m || {}) as Record<string, unknown>;
              return `${msg.role === 'user' ? 'User' : 'Assistant'}: ${String(msg.content || '').slice(0, 500)}`;
            })
            .join('\n')
        : '';

      const collectionSummary =
        typeof body.collectionSummary === 'string'
          ? body.collectionSummary.trim().slice(0, 1000)
          : '';

      const ai = getGeminiClient();
      const contents = [
        collectionSummary ? `User's tracked plants: ${collectionSummary}` : '',
        history ? `Recent conversation:\n${history}` : '',
        `Current question: ${prompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

     const response = await generateWithFallback(ai, {
        contents,
        config: {
          systemInstruction:
            'You are a knowledgeable botanical care assistant inside Plant Care AI. Format every reply cleanly like ChatGPT using short Markdown headings (###), bullet points (- ), and **bold** keywords. Always put each heading and bullet point on a new line. Keep answers concise, scannable, and practical. Tailor advice to the user’s tracked plants when relevant.',
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'Empty response received from Gemini.' });
      }

      return res.json({ reply });
    } catch (err) {
      return handleGeminiError(
        res,
        err,
        'Unable to reach the botanical assistant right now. Please try again.'
      );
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Plant Care AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});