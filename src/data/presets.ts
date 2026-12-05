import type { DidacticLevel, DocCodeResult } from '../types/docCode.ts';

export interface StudioPreset {
  id: string;
  label: string;
  idea: string;
  technologies: string;
  level: DidacticLevel;
}

export const PRESETS_BY_LEVEL: Record<DidacticLevel, StudioPreset[]> = {
  Básico: [
    {
      id: 'basic-express-route',
      label: 'Rota GET com parâmetros no Express',
      idea: 'Criar uma rota GET no Express que lê parâmetros de rota e query string, valida um ID numérico e retorna uma resposta JSON.',
      technologies: 'Node.js, Express, TypeScript',
      level: 'Básico',
    },
    {
      id: 'basic-react-form',
      label: 'Formulário controlado com validação em React',
      idea: 'Criar um componente de formulário controlado em React com estado de campos, validação simples de e-mail e mensagem de envio.',
      technologies: 'React 19, TypeScript',
      level: 'Básico',
    },
    {
      id: 'basic-fastapi-endpoint',
      label: 'Endpoint POST tipado com FastAPI',
      idea: 'Criar um endpoint POST básico no FastAPI usando modelo Pydantic para validar título e prioridade de uma tarefa.',
      technologies: 'Python, FastAPI, Pydantic v2',
      level: 'Básico',
    },
  ],
  Intermediário: [
    {
      id: 'inter-express-rate-limit',
      label: 'Rate limiter em Express + TypeScript',
      idea: 'Implementar um middleware de rate limiting com janela deslizante por IP e cabeçalhos Retry-After em uma API Express.',
      technologies: 'Node.js, Express, TypeScript',
      level: 'Intermediário',
    },
    {
      id: 'inter-react-debounce',
      label: 'Hook de debounce com AbortController em React',
      idea: 'Criar um custom hook para busca assíncrona com debounce e cancelamento automático de requisições anteriores usando AbortController.',
      technologies: 'React 19, TypeScript, Fetch API',
      level: 'Intermediário',
    },
    {
      id: 'inter-drizzle-pagination',
      label: 'Consulta paginada com Drizzle ORM',
      idea: 'Implementar uma consulta paginada baseada em cursor com filtros dinâmicos e tipagem estrita usando Drizzle ORM e PostgreSQL.',
      technologies: 'Node.js, TypeScript, Drizzle ORM, PostgreSQL',
      level: 'Intermediário',
    },
  ],
  Avançado: [
    {
      id: 'adv-fastapi-lifespan',
      label: 'Validação e lifespan assíncrono no FastAPI',
      idea: 'Criar um endpoint com validação customizada via Pydantic v2 e gerenciamento de pool de conexões no lifespan assíncrono da aplicação.',
      technologies: 'Python, FastAPI, Pydantic v2',
      level: 'Avançado',
    },
    {
      id: 'adv-node-sse-backpressure',
      label: 'Streaming SSE com controle de backpressure',
      idea: 'Implementar um endpoint Server-Sent Events em Node.js respeitando backpressure de escrita do stream, heartbeat e limpeza de abort.',
      technologies: 'Node.js, Express, TypeScript',
      level: 'Avançado',
    },
    {
      id: 'adv-rust-tokio-worker',
      label: 'Worker concorrente com Tokio e retry exponencial',
      idea: 'Construir um worker assíncrono em Rust limitando concorrência com Semaphore do Tokio e aplicando backoff exponencial com jitter.',
      technologies: 'Rust, Tokio, Reqwest',
      level: 'Avançado',
    },
  ],
};

export function getPresetsByLevel(level: DidacticLevel): StudioPreset[] {
  return PRESETS_BY_LEVEL[level] ?? PRESETS_BY_LEVEL.Intermediário;
}

export const STUDIO_PRESETS: StudioPreset[] = PRESETS_BY_LEVEL.Intermediário;

export const DEMO_EXAMPLE_RESULT: DocCodeResult = {
  idea: 'Implementar um middleware de rate limiting com janela deslizante por IP e cabeçalhos Retry-After em uma API Express.',
  technologies: 'Node.js, Express, TypeScript',
  level: 'Intermediário',
  filename: 'src/middleware/rateLimiter.ts',
  language: 'typescript',
  isDemo: true,
  searchQueries: [
    'site:expressjs.com writing middleware RequestHandler',
    'site:nodejs.org process.hrtime monotonic clock timers',
    'site:developer.mozilla.org HTTP 429 Too Many Requests Retry-After',
  ],
  docs: [
    {
      index: 1,
      title: 'Writing middleware for use in Express apps',
      uri: 'https://expressjs.com/en/guide/writing-middleware.html',
      domain: 'expressjs.com',
      summary:
        'Define o ciclo de execução de middlewares no Express usando (req, res, next), permitindo interceptar requisições antes das rotas e encerrar o fluxo com res.status().',
      sourceType: 'grounding',
    },
    {
      index: 2,
      title: 'MDN: 429 Too Many Requests & Retry-After',
      uri: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429',
      domain: 'developer.mozilla.org',
      summary:
        'Especifica o status HTTP 429 para limitação de taxa e o cabeçalho Retry-After em segundos indicando quando o cliente pode tentar novamente.',
      sourceType: 'grounding',
    },
    {
      index: 3,
      title: 'Express API: req.ip & trust proxy',
      uri: 'https://expressjs.com/en/5x/api.html#req.ip',
      domain: 'expressjs.com',
      summary:
        'Explica como obter o endereço remoto confiável do cliente via req.ip quando a aplicação opera atrás de proxies reversos.',
      sourceType: 'grounding',
    },
    {
      index: 4,
      title: 'Node.js Timers & Monotonic Time',
      uri: 'https://nodejs.org/api/perf_hooks.html#performancenow',
      domain: 'nodejs.org',
      summary:
        'Utiliza performance.now() da API perf_hooks como relógio monotônico imune a ajustes do relógio do sistema ao calcular janelas temporais.',
      sourceType: 'grounding',
    },
  ],
  code: `import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { performance } from 'node:perf_hooks';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

// [Doc 4 - Node.js Timers & Monotonic Time]: Armazena timestamps monotônicos (performance.now)
// por chave de cliente para evitar distorções caso o relógio do servidor seja ajustado.
const requestLog = new Map<string, number[]>();

export function createSlidingWindowLimiter(options: RateLimitOptions): RequestHandler {
  const { windowMs, maxRequests } = options;

  // [Doc 1 - Writing middleware for use in Express apps]: Retorna uma função RequestHandler
  // com assinatura (req, res, next) para compor o pipeline HTTP do Express.
  return (req: Request, res: Response, next: NextFunction): void => {
    // [Doc 3 - Express API: req.ip & trust proxy]: Usa req.ip (respeitando app.set('trust proxy'))
    // em vez de ler cabeçalhos X-Forwarded-For manualmente sem validação.
    const clientKey = req.ip || 'unknown';
    const now = performance.now();
    const windowStart = now - windowMs;

    const timestamps = requestLog.get(clientKey) ?? [];
    const recentTimestamps = timestamps.filter((ts) => ts > windowStart);

    if (recentTimestamps.length >= maxRequests) {
      const oldestActive = recentTimestamps[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestActive + windowMs - now) / 1000)
      );

      // [Doc 2 - MDN: 429 Too Many Requests & Retry-After]: Sinaliza excesso de requisições
      // com status 429 e informa o tempo de espera padronizado no cabeçalho Retry-After.
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Muitas requisições em sequência. Aguarde antes de tentar novamente.',
        retryAfterSeconds,
      });
      return;
    }

    recentTimestamps.push(now);
    requestLog.set(clientKey, recentTimestamps);

    // [Doc 1 - Writing middleware for use in Express apps]: Chama next() apenas quando o limite
    // não foi atingido, liberando o fluxo para os próximos middlewares ou manipuladores de rota.
    next();
  };
}`,
};
