import type {
  DidacticLevel,
  DocCodeResult,
  GenerateRequestPayload,
  GroundingChunkInput,
  OfficialDocItem,
  UrlMetadataInput,
} from '../types/docCode.ts';

const VALID_LEVELS: DidacticLevel[] = ['Básico', 'Intermediário', 'Avançado'];

export function validateGenerateRequest(
  body: unknown
): { ok: true; data: GenerateRequestPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Corpo da requisição inválido.' };
  }

  const record = body as Record<string, unknown>;
  const idea = typeof record.idea === 'string' ? record.idea.trim() : '';
  const technologies = typeof record.technologies === 'string' ? record.technologies.trim() : '';
  const level = record.level as DidacticLevel;

  if (idea.length < 3) {
    return {
      ok: false,
      error: 'Descreva a ideia ou funcionalidade desejada com pelo menos 3 caracteres.',
    };
  }
  if (idea.length > 1500) {
    return {
      ok: false,
      error: 'A descrição da ideia excede o limite de 1500 caracteres.',
    };
  }
  if (technologies.length < 1) {
    return {
      ok: false,
      error: 'Informe ao menos uma tecnologia ou linguagem.',
    };
  }
  if (technologies.length > 300) {
    return {
      ok: false,
      error: 'O campo de tecnologias excede o limite de 300 caracteres.',
    };
  }
  if (!VALID_LEVELS.includes(level)) {
    return {
      ok: false,
      error: 'Selecione um nível didático válido: Básico, Intermediário ou Avançado.',
    };
  }

  return {
    ok: true,
    data: { idea, technologies, level },
  };
}

export function buildGeminiPrompt(payload: GenerateRequestPayload): string {
  const levelGuidelines: Record<DidacticLevel, string> = {
    Básico:
      'Nível Básico: código direto, passo a passo, fácil de acompanhar por iniciantes, evitando abstrações avançadas; comentários explicando o porquê de cada conceito fundamental.',
    Intermediário:
      'Nível Intermediário: código modular com boas práticas, tipagem e tratamento de erros adequados; comentários explicando padrões idiomáticos e garantias da API oficial.',
    Avançado:
      'Nível Avançado: arquitetura robusta pronta para produção (edge cases, performance, segurança, concorrência ou tipagem avançada); comentários aprofundando nuances e armadilhas descritas na documentação oficial.',
  };

  return `Você é um engenheiro de software sênior e educador técnico no DocCode Studio.

TAREFA:
1. Pesquise PRIORITARIAMENTE nas documentações oficiais das tecnologias informadas usando Google Search (e URL Context quando houver URLs relevantes) para garantir APIs atualizadas, assinaturas reais e boas práticas oficiais.
2. Gere uma implementação prática em código para a funcionalidade solicitada no nível didático pedido.
3. No código gerado, insira comentários didáticos numerados que referenciam explicitamente cada documentação listada na seção <<<SOURCES>>>, seguindo o padrão:
   // [Doc 1 - Nome da Doc]: explicação didática clara do conceito aplicado aqui...
   (Use o prefixo de comentário apropriado para a linguagem, ex: //, #, --, etc., sempre contendo [Doc N - Nome da Doc]:).

DADOS DO USUÁRIO:
- Ideia ou funcionalidade desejada: ${payload.idea}
- Tecnologias/Linguagens: ${payload.technologies}
- ${levelGuidelines[payload.level]}

REGRAS ESTRITAS DE SAÍDA:
Responda APENAS usando os blocos delimitados abaixo, em português do Brasil para explicações e resumos:

<<<SOURCES>>>
1 | Nome curto da documentação oficial | https://url-da-documentacao-consultada | Breve resumo (1 a 2 frases) do conceito extraído dessa documentação e como ele é usado no código.
2 | Nome curto da documentação oficial | https://url-da-documentacao-consultada | Breve resumo (1 a 2 frases) do conceito extraído dessa documentação e como ele é usado no código.
<<<END_SOURCES>>>

<<<LANGUAGE>>>
linguagem_para_highlight (ex: typescript, javascript, python, go, rust, java, csharp, sql, bash, html, css)
<<<FILENAME>>>
nome_sugerido_do_arquivo (ex: src/rateLimiter.ts)
<<<CODE>>>
código completo e funcional com os comentários didáticos [Doc 1 - ...], [Doc 2 - ...] referenciando exatamente os índices de <<<SOURCES>>>
<<<END_CODE>>>`;
}

export function extractSafeDomain(rawUrl: string, fallbackTitle?: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    if (fallbackTitle && fallbackTitle.includes('.')) {
      return fallbackTitle.trim();
    }
    return 'documentacao';
  }
}

export function isHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ParsedModelSource {
  index: number;
  title: string;
  url: string;
  summary: string;
}

export interface ParsedModelOutput {
  sources: ParsedModelSource[];
  language: string;
  filename: string;
  code: string;
}

export function parseStructuredModelOutput(rawText: string): ParsedModelOutput {
  const sourcesBlockMatch = rawText.match(/<<<SOURCES>>>([\s\S]*?)<<<END_SOURCES>>>/i);
  const languageMatch = rawText.match(/<<<LANGUAGE>>>\s*([^\n<]+)/i);
  const filenameMatch = rawText.match(/<<<FILENAME>>>\s*([^\n<]+)/i);
  const codeBlockMatch = rawText.match(/<<<CODE>>>([\s\S]*?)<<<END_CODE>>>/i);

  const sources: ParsedModelSource[] = [];
  if (sourcesBlockMatch) {
    const lines = sourcesBlockMatch[1]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    for (const line of lines) {
      const cleaned = line.replace(/^[-*]\s*/, '');
      const parts = cleaned.split('|').map((part) => part.trim());
      if (parts.length >= 4) {
        const indexNum = Number.parseInt(parts[0].replace(/[^\d]/g, ''), 10);
        sources.push({
          index: Number.isFinite(indexNum) && indexNum > 0 ? indexNum : sources.length + 1,
          title: parts[1] || `Documentação ${sources.length + 1}`,
          url: isHttpUrl(parts[2]) ? parts[2] : '',
          summary: parts.slice(3).join(' | '),
        });
      } else if (parts.length === 3) {
        const indexNum = Number.parseInt(parts[0].replace(/[^\d]/g, ''), 10);
        sources.push({
          index: Number.isFinite(indexNum) && indexNum > 0 ? indexNum : sources.length + 1,
          title: parts[1] || `Documentação ${sources.length + 1}`,
          url: '',
          summary: parts[2],
        });
      }
    }
  }

  let code = codeBlockMatch ? codeBlockMatch[1].trim() : '';
  if (!code) {
    // Fallback: extract first fenced code block if delimiters were omitted
    const fenced = rawText.match(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/);
    if (fenced) {
      code = fenced[2].trim();
    } else {
      code = rawText.trim();
    }
  } else {
    // Strip accidental markdown code fences inside <<<CODE>>>
    code = code
      .replace(/^```[a-zA-Z0-9_+-]*\r?\n/, '')
      .replace(/\r?\n```$/, '')
      .trim();
  }

  const rawLanguage = (languageMatch?.[1] ?? 'typescript').trim().toLowerCase();
  const language = rawLanguage.replace(/[^a-z0-9_+-]/g, '') || 'typescript';
  const filename = (filenameMatch?.[1] ?? `snippet.${guessExtension(language)}`).trim();

  return {
    sources,
    language,
    filename,
    code,
  };
}

function guessExtension(language: string): string {
  const map: Record<string, string> = {
    typescript: 'ts',
    tsx: 'tsx',
    javascript: 'js',
    jsx: 'jsx',
    python: 'py',
    go: 'go',
    rust: 'rs',
    java: 'java',
    csharp: 'cs',
    sql: 'sql',
    bash: 'sh',
    html: 'html',
    css: 'css',
  };
  return map[language] ?? 'txt';
}

export interface RealGroundingSource {
  uri: string;
  title: string;
  domain: string;
  sourceType: 'grounding' | 'url_context';
}

export function extractRealGroundingSources(
  chunks: GroundingChunkInput[] = [],
  urlMetadata: UrlMetadataInput[] = []
): RealGroundingSource[] {
  const seenUris = new Set<string>();
  const result: RealGroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!isHttpUrl(uri) || seenUris.has(uri)) continue;
    seenUris.add(uri);
    const rawTitle = chunk?.web?.title?.trim() || '';
    const domain = extractSafeDomain(uri, rawTitle);
    result.push({
      uri,
      title: rawTitle || domain,
      domain,
      sourceType: 'grounding',
    });
  }

  for (const meta of urlMetadata) {
    const uri = meta?.retrievedUrl?.trim();
    if (!isHttpUrl(uri) || seenUris.has(uri)) continue;
    if (meta.urlRetrievalStatus && meta.urlRetrievalStatus.includes('ERROR')) continue;
    seenUris.add(uri);
    const domain = extractSafeDomain(uri);
    result.push({
      uri,
      title: domain,
      domain,
      sourceType: 'url_context',
    });
  }

  return result;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúãõç]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

function scoreMatch(modelSource: ParsedModelSource, realSource: RealGroundingSource): number {
  let score = 0;
  const modelDomain = isHttpUrl(modelSource.url) ? extractSafeDomain(modelSource.url) : '';
  const realTitleDomain = realSource.title.trim().toLowerCase().replace(/^www\./, '');
  if (modelDomain) {
    if (modelDomain === realSource.domain || modelDomain === realTitleDomain) score += 10;
    else if (
      modelDomain.includes(realSource.domain) ||
      realSource.domain.includes(modelDomain) ||
      modelDomain.includes(realTitleDomain) ||
      realTitleDomain.includes(modelDomain)
    ) {
      score += 6;
    }
  }

  const realTitleLower = realSource.title.toLowerCase();
  const realDomainLower = realSource.domain.toLowerCase();
  const modelTokens = tokenize(`${modelSource.title} ${modelSource.url}`);

  for (const token of modelTokens) {
    if (realTitleLower.includes(token)) score += 3;
    if (realDomainLower.includes(token)) score += 2;
  }

  return score;
}

export function reconcileDocsWithGrounding(
  modelSources: ParsedModelSource[],
  realSources: RealGroundingSource[]
): OfficialDocItem[] {
  if (realSources.length === 0) {
    return modelSources.map((src, idx) => ({
      index: idx + 1,
      title: src.title,
      uri: src.url || '#',
      domain: src.url ? extractSafeDomain(src.url) : 'referencia',
      summary: src.summary,
      sourceType: 'reference',
    }));
  }

  const usedRealIndices = new Set<number>();
  const reconciled: OfficialDocItem[] = [];

  for (let i = 0; i < modelSources.length; i++) {
    const modelSrc = modelSources[i];
    let bestRealIdx = -1;
    let bestScore = -1;

    for (let j = 0; j < realSources.length; j++) {
      if (usedRealIndices.has(j)) continue;
      const s = scoreMatch(modelSrc, realSources[j]);
      if (s > bestScore) {
        bestScore = s;
        bestRealIdx = j;
      }
    }

    if (bestRealIdx === -1) {
      // Fallback: pick next unused real source
      bestRealIdx = realSources.findIndex((_, idx) => !usedRealIndices.has(idx));
    }

    if (bestRealIdx !== -1) {
      usedRealIndices.add(bestRealIdx);
      const real = realSources[bestRealIdx];
      const isBareDomainTitle =
        real.title.toLowerCase() === real.domain.toLowerCase() ||
        /^https?:\/\//i.test(real.title) ||
        /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(real.title.trim());

      const resolvedDomain =
        real.domain === 'vertexaisearch.cloud.google.com'
          ? isBareDomainTitle
            ? real.title.trim().replace(/^www\./, '')
            : isHttpUrl(modelSrc.url)
              ? extractSafeDomain(modelSrc.url)
              : real.domain
          : real.domain;

      reconciled.push({
        index: modelSrc.index || i + 1,
        title: isBareDomainTitle ? modelSrc.title : real.title,
        uri: real.uri,
        domain: resolvedDomain,
        summary: modelSrc.summary,
        sourceType: real.sourceType,
      });
    } else if (isHttpUrl(modelSrc.url)) {
      reconciled.push({
        index: modelSrc.index || i + 1,
        title: modelSrc.title,
        uri: modelSrc.url,
        domain: extractSafeDomain(modelSrc.url),
        summary: modelSrc.summary,
        sourceType: 'reference',
      });
    }
  }

  // Include remaining real grounding sources (up to 6 total) so every real source is visible
  for (let j = 0; j < realSources.length && reconciled.length < 6; j++) {
    if (usedRealIndices.has(j)) continue;
    const real = realSources[j];
    reconciled.push({
      index: reconciled.length + 1,
      title: real.title,
      uri: real.uri,
      domain: real.domain,
      summary:
        'Fonte oficial consultada via Google Search Grounding durante a pesquisa da solução.',
      sourceType: real.sourceType,
    });
  }

  // Normalize sequential 1..N indices
  return reconciled.map((doc, idx) => ({
    ...doc,
    index: idx + 1,
  }));
}

export function buildDocCodeResult(params: {
  payload: GenerateRequestPayload;
  rawText: string;
  groundingChunks?: GroundingChunkInput[];
  urlMetadata?: UrlMetadataInput[];
  searchQueries?: string[];
}): DocCodeResult {
  const parsed = parseStructuredModelOutput(params.rawText);
  const realSources = extractRealGroundingSources(
    params.groundingChunks ?? [],
    params.urlMetadata ?? []
  );
  const docs = reconcileDocsWithGrounding(parsed.sources, realSources);

  return {
    idea: params.payload.idea,
    technologies: params.payload.technologies,
    level: params.payload.level,
    filename: parsed.filename,
    language: parsed.language,
    code: parsed.code,
    docs,
    searchQueries: (params.searchQueries ?? []).filter((q) => typeof q === 'string' && q.trim().length > 0),
  };
}

export interface CodeReferenceMap {
  lineToDocs: Record<number, number[]>;
  docToLines: Record<number, number[]>;
}

export function extractCodeDocReferences(code: string): CodeReferenceMap {
  const lineToDocs: Record<number, number[]> = {};
  const docToLines: Record<number, number[]> = {};
  const lines = code.split(/\r?\n/);

  const regex = /\[Doc\s+(\d+)(?:\s*[-–:]\s*[^\]]*)?\]/gi;

  lines.forEach((line, idx) => {
    const lineNumber = idx + 1;
    let match: RegExpExecArray | null;
    regex.lastIndex = 0;
    const foundOnLine = new Set<number>();

    while ((match = regex.exec(line)) !== null) {
      const docNum = Number.parseInt(match[1], 10);
      if (Number.isFinite(docNum) && docNum > 0) {
        foundOnLine.add(docNum);
      }
    }

    if (foundOnLine.size > 0) {
      const docNums = Array.from(foundOnLine);
      lineToDocs[lineNumber] = docNums;
      for (const docNum of docNums) {
        if (!docToLines[docNum]) docToLines[docNum] = [];
        docToLines[docNum].push(lineNumber);
      }
    }
  });

  return { lineToDocs, docToLines };
}
