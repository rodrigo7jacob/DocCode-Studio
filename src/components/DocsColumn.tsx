import { BookOpen, ExternalLink } from 'lucide-react';
import type { OfficialDocItem } from '../types/docCode.ts';

interface DocsColumnProps {
  docs: OfficialDocItem[];
  searchQueries: string[];
  docToLines: Record<number, number[]>;
  selectedDocIndex: number | null;
  isLoading: boolean;
  isDemo?: boolean;
  onSelectDoc: (docIndex: number) => void;
  onLoadDemo: () => void;
}

export function DocsColumn({
  docs,
  searchQueries,
  docToLines,
  selectedDocIndex,
  isLoading,
  isDemo,
  onSelectDoc,
  onLoadDemo,
}: DocsColumnProps) {
  return (
    <section
      id="docs-column"
      aria-labelledby="docs-column-heading"
      className="scroll-mt-20 flex flex-col rounded-xl border border-slate-800/90 bg-[#111827] lg:col-span-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 px-5 py-4">
        <div>
          <h2
            id="docs-column-heading"
            className="font-display text-base font-semibold text-slate-100"
          >
            Documentações Oficiais Consultadas
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {isLoading
              ? 'Buscando fontes oficiais com Google Search Grounding...'
              : docs.length > 0
                ? `${docs.length} ${docs.length === 1 ? 'fonte vinculada' : 'fontes vinculadas'} · ${isDemo ? 'Exemplo demonstrativo' : 'Grounding Metadata'}`
                : 'Links reais e conceitos extraídos aparecerão aqui'}
          </p>
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-5">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Carregando documentações">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-lg border border-slate-800/80 bg-[#0B0F17] p-4 animate-pulse"
              >
                <div className="mb-2.5 flex items-center gap-2">
                  <div className="h-4 w-10 rounded bg-slate-800" />
                  <div className="h-4 w-48 rounded bg-slate-800" />
                </div>
                <div className="mb-3 h-3 w-36 rounded bg-slate-800/80" />
                <div className="space-y-1.5">
                  <div className="h-3 w-full rounded bg-slate-800/70" />
                  <div className="h-3 w-4/5 rounded bg-slate-800/70" />
                </div>
              </div>
            ))}
          </div>
        ) : docs.length === 0 ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B0F17]/60 px-6 py-10 text-center">
            <BookOpen className="mb-3 h-7 w-7 text-slate-500" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-200">
              Nenhuma documentação consultada ainda
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
              Preencha os campos acima para consultar documentações oficiais em tempo real, ou
              explore um resultado completo de demonstração.
            </p>
            <button
              type="button"
              onClick={onLoadDemo}
              className="mt-4 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 transition-colors"
            >
              Ver exemplo completo
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <ol className="space-y-3">
              {docs.map((doc) => {
                const referencedLines = docToLines[doc.index] ?? [];
                const isSelected = selectedDocIndex === doc.index;
                const formattedNumber = String(doc.index).padStart(2, '0');
                const hasRealUrl = doc.uri && doc.uri !== '#';

                return (
                  <li
                    key={`${doc.index}-${doc.uri}`}
                    id={`doc-card-${doc.index}`}
                    className={`rounded-lg border p-4 transition-colors ${
                      isSelected
                        ? 'border-sky-500/70 bg-sky-500/[0.07]'
                        : 'border-slate-800/90 bg-[#0B0F17] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs font-semibold tabular-nums text-sky-400 shrink-0">
                            Doc {formattedNumber}
                          </span>
                          <h3 className="font-display text-sm font-semibold text-slate-100 leading-snug">
                            {doc.title}
                          </h3>
                        </div>

                        {hasRealUrl ? (
                          <a
                            href={doc.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                            title={doc.uri}
                          >
                            <span className="truncate font-mono">{doc.domain}</span>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span className="shrink-0">Abrir documentação</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="mt-1.5 block font-mono text-xs text-slate-500">
                            {doc.domain}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {doc.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        {referencedLines.length > 0
                          ? `Citada nas linhas ${referencedLines.join(', ')}`
                          : 'Contexto de apoio da pesquisa'}
                      </span>

                      {referencedLines.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onSelectDoc(doc.index)}
                          className={`font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                            isSelected
                              ? 'text-sky-300 underline underline-offset-2'
                              : 'text-slate-300 hover:text-sky-300'
                          }`}
                        >
                          {isSelected ? 'Destacada no código' : 'Destacar no código'}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {searchQueries.length > 0 && (
              <div className="pt-2 text-xs text-slate-500">
                <span className="font-medium text-slate-400">Consultas executadas: </span>
                <span className="font-mono">{searchQueries.join(' · ')}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
