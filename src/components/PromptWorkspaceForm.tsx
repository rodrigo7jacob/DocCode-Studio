import type { FormEvent, RefObject } from 'react';
import { Layers, Loader2, Search } from 'lucide-react';
import type { DidacticLevel } from '../types/docCode.ts';
import { getPresetsByLevel, type StudioPreset } from '../data/presets.ts';

interface PromptWorkspaceFormProps {
  idea: string;
  technologies: string;
  level: DidacticLevel;
  isLoading: boolean;
  isSuggestingTech: boolean;
  techSuggestions: string[];
  techSuggestError: string | null;
  validationError: string | null;
  ideaInputRef: RefObject<HTMLTextAreaElement | null>;
  onIdeaChange: (value: string) => void;
  onTechnologiesChange: (value: string) => void;
  onLevelChange: (level: DidacticLevel) => void;
  onSelectPreset: (preset: StudioPreset) => void;
  onRequestAiTechSuggestions: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const DIDACTIC_LEVELS: { value: DidacticLevel; hint: string }[] = [
  {
    value: 'Básico',
    hint: 'Passo a passo direto, explicando fundamentos e conceitos essenciais da API.',
  },
  {
    value: 'Intermediário',
    hint: 'Código modular com boas práticas, tipagem e padrões idiomáticos oficiais.',
  },
  {
    value: 'Avançado',
    hint: 'Arquitetura robusta para produção, edge cases, concorrência e performance.',
  },
];

export function PromptWorkspaceForm({
  idea,
  technologies,
  level,
  isLoading,
  isSuggestingTech,
  techSuggestions,
  techSuggestError,
  validationError,
  ideaInputRef,
  onIdeaChange,
  onTechnologiesChange,
  onLevelChange,
  onSelectPreset,
  onRequestAiTechSuggestions,
  onSubmit,
}: PromptWorkspaceFormProps) {
  const activeHint =
    DIDACTIC_LEVELS.find((item) => item.value === level)?.hint ?? '';
  const levelPresets = getPresetsByLevel(level);
  const canSuggestWithAi = idea.trim().length >= 3 && !isLoading && !isSuggestingTech;

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="scroll-mt-20 rounded-xl border border-slate-800/90 bg-[#111827] p-5 sm:p-6"
    >
      <div className="mb-5 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="studio-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-100 text-balance sm:text-[26px]"
          >
            Pesquise documentações oficiais e gere código didático
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-3xl">
            Informe o que deseja construir e as tecnologias envolvidas. O backend consulta
            documentações oficiais via Google Search Grounding e URL Context e vincula cada fonte aos
            comentários do código.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-7">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="idea-input"
                className="text-sm font-medium text-slate-200"
              >
                Ideia ou funcionalidade desejada
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {idea.length}/1500
              </span>
            </div>
            <textarea
              ref={ideaInputRef}
              id="idea-input"
              name="idea"
              rows={4}
              value={idea}
              onChange={(e) => onIdeaChange(e.target.value)}
              placeholder="Ex: Implementar um middleware de rate limiting com janela deslizante por IP e cabeçalho Retry-After..."
              className="w-full flex-1 rounded-lg border border-slate-800 bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500/70 focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition-colors resize-y min-h-[112px]"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="tech-input"
                  className="text-sm font-medium text-slate-200"
                >
                  Tecnologias/Linguagens
                </label>

                <button
                  type="button"
                  onClick={onRequestAiTechSuggestions}
                  disabled={!canSuggestWithAi}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 whitespace-nowrap shrink-0 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:text-slate-500 transition-colors"
                >
                  {isSuggestingTech ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Sugerindo...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Refinar com IA</span>
                    </>
                  )}
                </button>
              </div>

              <input
                id="tech-input"
                name="technologies"
                type="text"
                value={technologies}
                onChange={(e) => onTechnologiesChange(e.target.value)}
                placeholder="Ex: Node.js, Express, TypeScript"
                className="w-full rounded-lg border border-slate-800 bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500/70 focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition-colors"
              />

              <div className="mt-2.5" aria-live="polite">
                {techSuggestions.length > 0 ? (
                  <div className="space-y-1.5">
                    <span className="block text-xs text-slate-400">
                      Sugestões para sua ideia (clique para preencher):
                    </span>
                    <div
                      role="group"
                      aria-label="Sugestões automáticas de tecnologias"
                      className="flex flex-wrap gap-1.5"
                    >
                      {techSuggestions.map((option) => {
                        const isSelected =
                          technologies.trim().toLowerCase() === option.toLowerCase();
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onTechnologiesChange(option)}
                            disabled={isLoading}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-50 ${
                              isSelected
                                ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                                : 'border-slate-800 bg-[#0B0F17] text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-slate-100'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Digite uma ideia ao lado para gerar sugestões automáticas de stack.
                  </p>
                )}

                {techSuggestError && (
                  <p className="mt-1.5 text-xs text-amber-300" role="status">
                    {techSuggestError}
                  </p>
                )}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-slate-200">
                Nível didático
              </span>
              <div
                role="group"
                aria-label="Nível didático"
                className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-[#0B0F17] p-1"
              >
                {DIDACTIC_LEVELS.map((option) => {
                  const isActive = level === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onLevelChange(option.value)}
                      className={`rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                        isActive
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                      }`}
                    >
                      {option.value}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">{activeHint}</p>
            </div>
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-200"
          >
            {validationError}
          </div>
        )}

        <div
          id="presets"
          className="flex flex-col gap-4 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <span className="text-xs font-medium text-slate-400 mr-1">
              Exemplos rápidos ({level}):
            </span>
            {levelPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                disabled={isLoading}
                className="rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-50 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Consultando documentações...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Gerar código documentado</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
