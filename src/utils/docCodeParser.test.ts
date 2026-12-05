import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDocCodeResult,
  extractCodeDocReferences,
  extractRealGroundingSources,
  parseStructuredModelOutput,
  reconcileDocsWithGrounding,
  validateGenerateRequest,
} from './docCodeParser';
import { splitHighlightedHtmlByLines } from './highlightCode';

test('splitHighlightedHtmlByLines preserves open span tags across multiline comments', () => {
  const html = '<span class="hljs-comment">/* linha 1\nlinha 2 */</span>\n<span class="hljs-keyword">const</span> x = 1;';
  const lines = splitHighlightedHtmlByLines(html);
  assert.equal(lines.length, 3);
  assert.equal(lines[0], '<span class="hljs-comment">/* linha 1</span>');
  assert.equal(lines[1], '<span class="hljs-comment">linha 2 */</span>');
  assert.equal(lines[2], '<span class="hljs-keyword">const</span> x = 1;');
});

test('validateGenerateRequest rejects empty or invalid inputs and accepts valid payload', () => {
  assert.equal(validateGenerateRequest(null).ok, false);
  assert.equal(
    validateGenerateRequest({ idea: 'ab', technologies: 'Node', level: 'Básico' }).ok,
    false
  );
  assert.equal(
    validateGenerateRequest({ idea: 'Rate limiter', technologies: '', level: 'Básico' }).ok,
    false
  );
  assert.equal(
    validateGenerateRequest({ idea: 'Rate limiter', technologies: 'Node', level: 'Expert' }).ok,
    false
  );

  const valid = validateGenerateRequest({
    idea: '  Middleware de rate limiting  ',
    technologies: ' Express, TypeScript ',
    level: 'Intermediário',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.idea, 'Middleware de rate limiting');
    assert.equal(valid.data.technologies, 'Express, TypeScript');
    assert.equal(valid.data.level, 'Intermediário');
  }
});

test('parseStructuredModelOutput parses sources, language, filename, and strips accidental fences', () => {
  const sample = `
<<<SOURCES>>>
1 | Express Middleware Guide | https://expressjs.com/en/guide/using-middleware.html | Define funções de middleware com acesso a req, res e next.
2 | TypeScript RequestHandler | https://expressjs.com/en/4x/api.html | Tipagem oficial RequestHandler para segurança de tipos.
<<<END_SOURCES>>>
<<<LANGUAGE>>>
typescript
<<<FILENAME>>>
src/rateLimiter.ts
<<<CODE>>>
\`\`\`typescript
// [Doc 1 - Express Middleware Guide]: Registra middleware no pipeline HTTP.
export function createLimiter() {}
\`\`\`
<<<END_CODE>>>
`;

  const parsed = parseStructuredModelOutput(sample);
  assert.equal(parsed.sources.length, 2);
  assert.equal(parsed.sources[0].title, 'Express Middleware Guide');
  assert.equal(parsed.language, 'typescript');
  assert.equal(parsed.filename, 'src/rateLimiter.ts');
  assert.ok(parsed.code.startsWith('// [Doc 1 - Express Middleware Guide]'));
  assert.equal(parsed.code.includes('```'), false);
});

test('extractRealGroundingSources deduplicates chunks and merges urlContext metadata', () => {
  const real = extractRealGroundingSources(
    [
      { web: { uri: 'https://react.dev/reference/react/useEffect', title: 'useEffect – React' } },
      { web: { uri: 'https://react.dev/reference/react/useEffect', title: 'Duplicate' } },
      { web: { uri: 'javascript:alert(1)', title: 'Unsafe' } },
    ],
    [
      { retrievedUrl: 'https://react.dev/reference/react/useState', urlRetrievalStatus: 'URL_RETRIEVAL_STATUS_SUCCESS' },
      { retrievedUrl: 'https://react.dev/bad', urlRetrievalStatus: 'URL_RETRIEVAL_STATUS_ERROR' },
    ]
  );

  assert.equal(real.length, 2);
  assert.equal(real[0].domain, 'react.dev');
  assert.equal(real[0].sourceType, 'grounding');
  assert.equal(real[1].sourceType, 'url_context');
});

test('reconcileDocsWithGrounding prioritizes real groundingMetadata URIs and matches by domain/title', () => {
  const modelSources = [
    {
      index: 1,
      title: 'React useEffect',
      url: 'https://react.dev/reference/react/useEffect',
      summary: 'Sincroniza efeitos colaterais e cleanup.',
    },
    {
      index: 2,
      title: 'MDN setTimeout',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout',
      summary: 'Agenda execução assíncrona com retorno de ID para cancelamento.',
    },
  ];

  const realSources = extractRealGroundingSources([
    {
      web: {
        uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/mdn-123',
        title: 'developer.mozilla.org',
      },
    },
    {
      web: {
        uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/react-456',
        title: 'react.dev',
      },
    },
  ]);

  const docs = reconcileDocsWithGrounding(modelSources, realSources);
  assert.equal(docs.length, 2);
  assert.equal(docs[0].index, 1);
  assert.equal(docs[0].uri, 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/react-456');
  assert.equal(docs[0].title, 'React useEffect');
  assert.equal(docs[0].domain, 'react.dev');

  assert.equal(docs[1].index, 2);
  assert.equal(docs[1].uri, 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/mdn-123');
  assert.equal(docs[1].domain, 'developer.mozilla.org');
});

test('extractCodeDocReferences maps [Doc N - ...] comments to line numbers accurately', () => {
  const code = [
    '// [Doc 1 - Express Routing]: cria o roteador.',
    'const router = express.Router();',
    '// [Doc 2 - Zod]: valida payload e [Doc 1 - Express Routing]: retorna 400.',
    'export default router;',
  ].join('\n');

  const refs = extractCodeDocReferences(code);
  assert.deepEqual(refs.lineToDocs[1], [1]);
  assert.deepEqual(refs.lineToDocs[3], [2, 1]);
  assert.deepEqual(refs.docToLines[1], [1, 3]);
  assert.deepEqual(refs.docToLines[2], [3]);
});

test('buildDocCodeResult produces full result object with search queries', () => {
  const result = buildDocCodeResult({
    payload: {
      idea: 'Debounce hook',
      technologies: 'React, TypeScript',
      level: 'Básico',
    },
    rawText: `<<<SOURCES>>>
1 | React Hooks | https://react.dev/reference/react | Hooks de estado e efeito.
<<<END_SOURCES>>>
<<<LANGUAGE>>>
typescript
<<<FILENAME>>>
useDebounce.ts
<<<CODE>>>
// [Doc 1 - React Hooks]: usa useEffect para cleanup.
export const useDebounce = () => {};
<<<END_CODE>>>`,
    groundingChunks: [
      { web: { uri: 'https://react.dev/reference/react', title: 'Built-in React Hooks – React' } },
    ],
    searchQueries: ['react.dev useEffect cleanup'],
  });

  assert.equal(result.docs[0].title, 'Built-in React Hooks – React');
  assert.equal(result.docs[0].uri, 'https://react.dev/reference/react');
  assert.deepEqual(result.searchQueries, ['react.dev useEffect cleanup']);
  assert.equal(result.filename, 'useDebounce.ts');
});
