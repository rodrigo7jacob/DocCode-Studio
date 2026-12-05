import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildDocCodeResult,
  buildGeminiPrompt,
  validateGenerateRequest,
} from './src/utils/docCodeParser.ts';
import {
  parseTechSuggestionsResponse,
  validateSuggestTechRequest,
} from './src/utils/techSuggester.ts';
import type { GroundingChunkInput, UrlMetadataInput } from './src/types/docCode.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  maxAttempts = 2
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }, { urlContext: {} }],
        },
      });
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ECONNRESET');
      if (!isTransient || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function formatApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Chave da API Gemini inválida ou sem permissão. Verifique a variável GEMINI_API_KEY em Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Limite de requisições da API Gemini atingido no momento. Aguarde alguns instantes e tente novamente.',
    };
  }
  return {
    status: 500,
    message: `Não foi possível consultar as documentações e gerar o código: ${raw}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate', async (req, res) => {
    const validation = validateGenerateRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY não configurada no servidor. Configure a chave em Settings > Secrets para consultar as documentações via Gemini.',
      });
      return;
    }

    try {
      const prompt = buildGeminiPrompt(validation.data);
      const response = await generateWithRetry(ai, prompt);
      const rawText = response.text?.trim() ?? '';

      if (!rawText) {
        res.status(502).json({
          error: 'O modelo retornou uma resposta vazia. Tente reformular a funcionalidade desejada.',
        });
        return;
      }

      const candidate = response.candidates?.[0] as
        | {
            groundingMetadata?: {
              groundingChunks?: GroundingChunkInput[];
              webSearchQueries?: string[];
            };
            urlContextMetadata?: {
              urlMetadata?: UrlMetadataInput[];
            };
          }
        | undefined;

      const groundingChunks = candidate?.groundingMetadata?.groundingChunks ?? [];
      const webSearchQueries = candidate?.groundingMetadata?.webSearchQueries ?? [];
      const urlMetadata = candidate?.urlContextMetadata?.urlMetadata ?? [];

      const result = buildDocCodeResult({
        payload: validation.data,
        rawText,
        groundingChunks,
        urlMetadata,
        searchQueries: webSearchQueries,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/suggest-tech', async (req, res) => {
    const validation = validateSuggestTechRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY não configurada no servidor. Configure a chave em Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Sugira 4 combinações concisas e populares de tecnologias/linguagens ideais para implementar a seguinte ideia:\n"${validation.idea}"\nCada opção deve listar de 2 a 4 tecnologias separadas por vírgula (ex: "Node.js, Express, TypeScript, Redis").`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Lista de 4 stacks recomendadas separadas por vírgula.',
              },
            },
            required: ['suggestions'],
          },
        },
      });

      const suggestions = parseTechSuggestionsResponse(response.text ?? '{}', 4);
      res.json({ suggestions });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DocCode Studio running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DocCode Studio server:', err);
  process.exit(1);
});
