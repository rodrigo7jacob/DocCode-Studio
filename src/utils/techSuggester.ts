export interface TechSuggestionRule {
  keywords: string[];
  suggestions: string[];
}

const TECH_RULES: TechSuggestionRule[] = [
  {
    keywords: ['rust', 'axum', 'actix', 'tokio', 'cargo'],
    suggestions: [
      'Rust, Axum, Tokio, Serde',
      'Rust, Actix Web, Tokio, SQLx',
      'Rust, Tokio, Reqwest',
    ],
  },
  {
    keywords: ['golang', 'go ', 'gin', 'fiber', 'echo', 'goroutine'],
    suggestions: [
      'Go, net/http, encoding/json',
      'Go, Gin, pgx, Redis',
      'Go, Echo, SQLC',
    ],
  },
  {
    keywords: ['python', 'fastapi', 'django', 'flask', 'pydantic', 'asyncio', 'pandas'],
    suggestions: [
      'Python, FastAPI, Pydantic v2',
      'Python, Django, Django REST Framework',
      'Python, asyncio, httpx',
    ],
  },
  {
    keywords: ['react', 'next', 'nextjs', 'hook', 'jsx', 'tsx', 'componente', 'tabela', 'formulario', 'frontend', 'ui'],
    suggestions: [
      'React 19, TypeScript, Tailwind CSS',
      'Next.js, TypeScript, App Router',
      'React 19, TypeScript, Fetch API',
    ],
  },
  {
    keywords: ['vue', 'nuxt', 'pinia'],
    suggestions: [
      'Vue 3, TypeScript, Pinia',
      'Nuxt 3, TypeScript, Tailwind CSS',
    ],
  },
  {
    keywords: ['java', 'spring', 'springboot', 'maven', 'gradle'],
    suggestions: [
      'Java 21, Spring Boot 3, Spring Web',
      'Java 21, Spring Boot, Spring Data JPA',
    ],
  },
  {
    keywords: ['c#', 'csharp', 'dotnet', '.net', 'aspnet'],
    suggestions: [
      'C#, .NET 9, ASP.NET Core Minimal APIs',
      'C#, .NET 9, Entity Framework Core',
    ],
  },
  {
    keywords: ['redis', 'rate limit', 'rate limiting', 'janela deslizante', 'cache', 'fila', 'worker', 'bullmq', 'job'],
    suggestions: [
      'Node.js, Express, TypeScript, Redis',
      'Python, FastAPI, redis-py',
      'Go, net/http, go-redis',
    ],
  },
  {
    keywords: ['jwt', 'oauth', 'autenticacao', 'login', 'sessao', 'rbac', 'permissao', 'token'],
    suggestions: [
      'Node.js, Express, TypeScript, jose',
      'Python, FastAPI, PyJWT, Pydantic v2',
      'Next.js, TypeScript, Auth.js',
    ],
  },
  {
    keywords: ['postgres', 'postgresql', 'sql', 'mysql', 'sqlite', 'prisma', 'drizzle', 'banco', 'query', 'paginacao'],
    suggestions: [
      'Node.js, TypeScript, Drizzle ORM, PostgreSQL',
      'Python, FastAPI, SQLAlchemy, PostgreSQL',
      'Go, pgx, PostgreSQL',
    ],
  },
  {
    keywords: ['websocket', 'tempo real', 'chat', 'socket', 'streaming', 'sse', 'notificacao'],
    suggestions: [
      'Node.js, Express, TypeScript, ws',
      'Python, FastAPI, WebSockets',
      'React 19, TypeScript, EventSource',
    ],
  },
  {
    keywords: ['validacao', 'schema', 'zod', 'formulario', 'payload'],
    suggestions: [
      'TypeScript, Zod, Express',
      'React 19, TypeScript, Zod',
      'Python, Pydantic v2, FastAPI',
    ],
  },
  {
    keywords: ['upload', 'arquivo', 'csv', 'pdf', 'stream', 's3', 'imagem'],
    suggestions: [
      'Node.js, TypeScript, Multer, Streams',
      'Python, FastAPI, aiofiles',
      'Go, net/http, io.Reader',
    ],
  },
  {
    keywords: ['scrape', 'scraper', 'crawler', 'html', 'parsing', 'extracao'],
    suggestions: [
      'Python, httpx, BeautifulSoup4',
      'Node.js, TypeScript, Cheerio, Fetch API',
      'Go, Colly',
    ],
  },
  {
    keywords: ['teste', 'testes', 'unitario', 'mock', 'e2e', 'playwright'],
    suggestions: [
      'Node.js, TypeScript, node:test',
      'TypeScript, Vitest, Testing Library',
      'Python, pytest, httpx',
    ],
  },
  {
    keywords: ['cli', 'terminal', 'comando', 'script', 'automacao'],
    suggestions: [
      'Node.js, TypeScript, Commander',
      'Python, Typer, Rich',
      'Go, Cobra',
    ],
  },
  {
    keywords: ['api', 'rest', 'endpoint', 'middleware', 'webhook', 'http', 'servidor', 'backend', 'express', 'node'],
    suggestions: [
      'Node.js, Express, TypeScript',
      'Python, FastAPI, Pydantic v2',
      'Go, net/http, chi',
    ],
  },
];

const DEFAULT_FALLBACK_SUGGESTIONS = [
  'Node.js, Express, TypeScript',
  'Python, FastAPI, Pydantic v2',
  'React 19, TypeScript, Tailwind CSS',
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function suggestTechnologiesFromIdea(idea: string, maxResults = 4): string[] {
  const trimmed = idea.trim();
  if (trimmed.length < 3) {
    return [];
  }

  const normalized = ` ${normalizeText(trimmed)} `;
  const scores = new Map<string, number>();

  for (const rule of TECH_RULES) {
    let matchCount = 0;
    for (const kw of rule.keywords) {
      const normalizedKw = normalizeText(kw);
      if (normalized.includes(normalizedKw)) {
        matchCount += normalizedKw.length >= 5 ? 2 : 1;
      }
    }

    if (matchCount > 0) {
      rule.suggestions.forEach((stack, idx) => {
        const positionBonus = rule.suggestions.length - idx;
        const nextScore = (scores.get(stack) ?? 0) + matchCount * 10 + positionBonus;
        scores.set(stack, nextScore);
      });
    }
  }

  if (scores.size === 0) {
    return DEFAULT_FALLBACK_SUGGESTIONS.slice(0, maxResults);
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([stack]) => stack)
    .slice(0, maxResults);
}

export function validateSuggestTechRequest(
  body: unknown
): { ok: true; idea: string } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Corpo da requisição inválido.' };
  }
  const idea =
    typeof (body as Record<string, unknown>).idea === 'string'
      ? ((body as Record<string, unknown>).idea as string).trim()
      : '';

  if (idea.length < 3) {
    return {
      ok: false,
      error: 'Digite ao menos 3 caracteres na ideia para sugerir tecnologias.',
    };
  }
  if (idea.length > 1500) {
    return {
      ok: false,
      error: 'A descrição da ideia excede o limite de 1500 caracteres.',
    };
  }

  return { ok: true, idea };
}

export function parseTechSuggestionsResponse(jsonText: string, maxResults = 4): string[] {
  try {
    const parsed = JSON.parse(jsonText) as { suggestions?: unknown };
    if (!Array.isArray(parsed?.suggestions)) return [];
    const unique = new Set<string>();
    for (const item of parsed.suggestions) {
      if (typeof item !== 'string') continue;
      const cleaned = item.trim().replace(/\s+/g, ' ');
      if (cleaned.length >= 2 && cleaned.length <= 80) {
        unique.add(cleaned);
      }
      if (unique.size >= maxResults) break;
    }
    return Array.from(unique);
  } catch {
    return [];
  }
}
