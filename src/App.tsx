import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { CodeViewerColumn } from './components/CodeViewerColumn.tsx';
import { DocsColumn } from './components/DocsColumn.tsx';
import { PromptWorkspaceForm } from './components/PromptWorkspaceForm.tsx';
import { TopBar } from './components/TopBar.tsx';
import { DEMO_EXAMPLE_RESULT, type StudioPreset } from './data/presets.ts';
import type { DidacticLevel, DocCodeResult } from './types/docCode.ts';
import {
  extractCodeDocReferences,
  validateGenerateRequest,
} from './utils/docCodeParser.ts';
import { suggestTechnologiesFromIdea } from './utils/techSuggester.ts';

export default function App() {
  const [idea, setIdea] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [level, setLevel] = useState<DidacticLevel>('Intermediário');

  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestingTech, setIsSuggestingTech] = useState(false);
  const [aiTechSuggestions, setAiTechSuggestions] = useState<string[]>([]);
  const [techSuggestError, setTechSuggestError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<DocCodeResult | null>(null);
  const [selectedDocIndex, setSelectedDocIndex] = useState<number | null>(null);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const ideaInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      handleLoadDemo();
    }
  }, []);

  const autoTechSuggestions = useMemo(
    () => suggestTechnologiesFromIdea(idea, 4),
    [idea]
  );

  const displayedTechSuggestions = useMemo(() => {
    if (aiTechSuggestions.length > 0) {
      return aiTechSuggestions;
    }
    return autoTechSuggestions;
  }, [aiTechSuggestions, autoTechSuggestions]);

  const codeReferences = useMemo(() => {
    if (!result?.code) {
      return { lineToDocs: {}, docToLines: {} };
    }
    return extractCodeDocReferences(result.code);
  }, [result?.code]);

  function handleLoadDemo() {
    setValidationError(null);
    setApiError(null);
    setTechSuggestError(null);
    setAiTechSuggestions([]);
    setIdea(DEMO_EXAMPLE_RESULT.idea);
    setTechnologies(DEMO_EXAMPLE_RESULT.technologies);
    setLevel(DEMO_EXAMPLE_RESULT.level);
    setResult(DEMO_EXAMPLE_RESULT);
    setSelectedDocIndex(1);
    setScrollTrigger(0);
  }

  function handleNewQuery() {
    setValidationError(null);
    setApiError(null);
    setTechSuggestError(null);
    setAiTechSuggestions([]);
    setResult(null);
    setSelectedDocIndex(null);
    setScrollTrigger(0);
    setIdea('');
    setTechnologies('');
    window.setTimeout(() => {
      ideaInputRef.current?.focus();
    }, 50);
  }

  function handleSelectPreset(preset: StudioPreset) {
    setValidationError(null);
    setApiError(null);
    setTechSuggestError(null);
    setAiTechSuggestions([]);
    setIdea(preset.idea);
    setTechnologies(preset.technologies);
    setLevel(preset.level);
    ideaInputRef.current?.focus();
  }

  async function handleRequestAiTechSuggestions() {
    const trimmedIdea = idea.trim();
    if (trimmedIdea.length < 3) {
      setTechSuggestError('Digite ao menos 3 caracteres na ideia para refinar com IA.');
      return;
    }

    setTechSuggestError(null);
    setIsSuggestingTech(true);
    try {
      const response = await fetch('/api/suggest-tech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: trimmedIdea }),
      });
      const data = (await response.json()) as { suggestions?: string[]; error?: string };
      if (!response.ok) {
        setTechSuggestError(
          data?.error || 'Não foi possível refinar sugestões via IA agora.'
        );
        return;
      }
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        setAiTechSuggestions(data.suggestions);
      } else {
        setTechSuggestError('Nenhuma sugestão adicional retornada; mantendo sugestões locais.');
      }
    } catch {
      setTechSuggestError('Falha ao conectar com o servidor; mantendo sugestões locais.');
    } finally {
      setIsSuggestingTech(false);
    }
  }

  function handleSelectDoc(docIndex: number) {
    setSelectedDocIndex(docIndex);
    setScrollTrigger((prev) => prev + 1);
    const card = document.getElementById(`doc-card-${docIndex}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  async function submitGeneration() {
    const check = validateGenerateRequest({ idea, technologies, level });
    if (!check.ok) {
      setValidationError(check.error);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setSelectedDocIndex(null);
    setScrollTrigger(0);
    setIsLoading(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(check.data),
      });

      const data = (await response.json()) as DocCodeResult & { error?: string };

      if (!response.ok) {
        setApiError(
          data?.error ||
            'Ocorreu uma falha ao consultar as documentações oficiais. Tente novamente.'
        );
        return;
      }

      setResult(data);
      if (data.docs.length > 0) {
        setSelectedDocIndex(data.docs[0].index);
      }
    } catch {
      setApiError(
        'Não foi possível conectar ao servidor do DocCode Studio. Verifique se o backend está ativo e tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitGeneration();
  }

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <TopBar
        hasResult={Boolean(result)}
        isLoading={isLoading}
        onLoadDemo={handleLoadDemo}
        onNewQuery={handleNewQuery}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <PromptWorkspaceForm
          idea={idea}
          technologies={technologies}
          level={level}
          isLoading={isLoading}
          isSuggestingTech={isSuggestingTech}
          techSuggestions={displayedTechSuggestions}
          techSuggestError={techSuggestError}
          validationError={validationError}
          ideaInputRef={ideaInputRef}
          onIdeaChange={(val) => {
            setIdea(val);
            if (aiTechSuggestions.length > 0) setAiTechSuggestions([]);
            if (techSuggestError) setTechSuggestError(null);
            if (validationError) setValidationError(null);
          }}
          onTechnologiesChange={(val) => {
            setTechnologies(val);
            if (validationError) setValidationError(null);
          }}
          onLevelChange={setLevel}
          onSelectPreset={handleSelectPreset}
          onRequestAiTechSuggestions={() => void handleRequestAiTechSuggestions()}
          onSubmit={handleSubmit}
        />

        {apiError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-red-200">
                  Erro ao consultar documentações
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-red-200/90">
                  {apiError}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void submitGeneration()}
              disabled={isLoading}
              className="rounded-lg border border-red-400/40 bg-red-950/60 px-3.5 py-2 text-xs font-medium text-red-100 whitespace-nowrap shrink-0 hover:bg-red-900/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <DocsColumn
            docs={result?.docs ?? []}
            searchQueries={result?.searchQueries ?? []}
            docToLines={codeReferences.docToLines}
            selectedDocIndex={selectedDocIndex}
            isLoading={isLoading}
            isDemo={result?.isDemo}
            onSelectDoc={handleSelectDoc}
            onLoadDemo={handleLoadDemo}
          />

          <CodeViewerColumn
            code={result?.code ?? ''}
            filename={result?.filename ?? ''}
            language={result?.language ?? 'typescript'}
            level={result?.level ?? null}
            lineToDocs={codeReferences.lineToDocs}
            selectedDocIndex={selectedDocIndex}
            scrollTrigger={scrollTrigger}
            isLoading={isLoading}
            onSelectDoc={handleSelectDoc}
          />
        </div>
      </main>

      <footer className="border-t border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>DocCode Studio · Referências ancoradas em documentações oficiais</span>
          <span>Links exibidos diretamente do groundingMetadata da consulta</span>
        </div>
      </footer>
    </div>
  );
}
