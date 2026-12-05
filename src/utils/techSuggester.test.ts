import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTechSuggestionsResponse,
  suggestTechnologiesFromIdea,
  validateSuggestTechRequest,
} from './techSuggester';

test('suggestTechnologiesFromIdea returns empty array for very short input', () => {
  assert.deepEqual(suggestTechnologiesFromIdea(''), []);
  assert.deepEqual(suggestTechnologiesFromIdea('  ab '), []);
});

test('suggestTechnologiesFromIdea detects backend + Redis rate limiting ideas', () => {
  const suggestions = suggestTechnologiesFromIdea(
    'Middleware de rate limiting com janela deslizante usando Redis'
  );
  assert.ok(suggestions.length >= 3);
  assert.equal(suggestions[0], 'Node.js, Express, TypeScript, Redis');
  assert.ok(suggestions.some((item) => item.includes('Redis') || item.includes('redis')));
});

test('suggestTechnologiesFromIdea prioritizes explicitly named technologies like Rust', () => {
  const suggestions = suggestTechnologiesFromIdea(
    'Construir uma API HTTP concorrente em Rust com Tokio'
  );
  assert.ok(suggestions.length >= 2);
  assert.ok(suggestions[0].startsWith('Rust'));
});

test('suggestTechnologiesFromIdea detects frontend React UI ideas', () => {
  const suggestions = suggestTechnologiesFromIdea(
    'Criar um componente de tabela com filtro e formulário em React'
  );
  assert.ok(suggestions.length >= 2);
  assert.ok(suggestions[0].includes('React'));
});

test('validateSuggestTechRequest validates idea length and payload shape', () => {
  assert.equal(validateSuggestTechRequest(null).ok, false);
  assert.equal(validateSuggestTechRequest({ idea: 'oi' }).ok, false);
  const okRes = validateSuggestTechRequest({ idea: '  API de pagamentos  ' });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.idea, 'API de pagamentos');
  }
});

test('parseTechSuggestionsResponse deduplicates and caps JSON suggestions', () => {
  const parsed = parseTechSuggestionsResponse(
    JSON.stringify({
      suggestions: [
        'Node.js, Express, TypeScript',
        'Node.js, Express, TypeScript',
        'Python, FastAPI, Pydantic v2',
        'Go, Gin, pgx',
        'Rust, Axum, Tokio',
        'Extra ignored',
      ],
    }),
    4
  );
  assert.deepEqual(parsed, [
    'Node.js, Express, TypeScript',
    'Python, FastAPI, Pydantic v2',
    'Go, Gin, pgx',
    'Rust, Axum, Tokio',
  ]);
});
