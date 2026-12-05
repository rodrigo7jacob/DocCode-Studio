import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, WrapText } from 'lucide-react';
import type { DidacticLevel } from '../types/docCode.ts';
import { highlightCodeToLines } from '../utils/highlightCode.ts';

interface CodeViewerColumnProps {
  code: string;
  filename: string;
  language: string;
  level: DidacticLevel | null;
  lineToDocs: Record<number, number[]>;
  selectedDocIndex: number | null;
  scrollTrigger: number;
  isLoading: boolean;
  onSelectDoc: (docIndex: number) => void;
}

export function CodeViewerColumn({
  code,
  filename,
  language,
  level,
  lineToDocs,
  selectedDocIndex,
  scrollTrigger,
  isLoading,
  onSelectDoc,
}: CodeViewerColumnProps) {
  const [copied, setCopied] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const highlightedLines = useMemo(() => {
    if (!code) return [];
    return highlightCodeToLines(code, language);
  }, [code, language]);

  useEffect(() => {
    if (!selectedDocIndex || scrollTrigger === 0) return;
    const firstMatchingLine = Object.entries(lineToDocs).find(([, docs]) =>
      docs.includes(selectedDocIndex)
    );
    if (firstMatchingLine && scrollContainerRef.current) {
      const lineNum = Number(firstMatchingLine[0]);
      const targetEl = lineRefs.current[lineNum];
      const container = scrollContainerRef.current;
      if (targetEl) {
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const offsetTop = targetRect.top - containerRect.top + container.scrollTop;
        const centeredTop = Math.max(0, offsetTop - container.clientHeight / 2 + targetEl.clientHeight / 2);
        container.scrollTo({ top: centeredTop, behavior: 'smooth' });
      }
    }
  }, [selectedDocIndex, scrollTrigger, lineToDocs]);

  async function handleCopyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <section
      id="code-column"
      aria-labelledby="code-column-heading"
      className="scroll-mt-20 flex flex-col rounded-xl border border-slate-800/90 bg-[#0D131F] lg:col-span-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#111827] px-5 py-4 rounded-t-xl">
        <div className="min-w-0">
          <h2
            id="code-column-heading"
            className="font-display text-base font-semibold text-slate-100 truncate"
          >
            {code ? filename : 'Visualizador de Código'}
          </h2>
          <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
            {isLoading
              ? 'Escrevendo código comentado com referências às docs...'
              : code
                ? `${language} · Nível ${level ?? 'Intermediário'} · ${highlightedLines.length} linhas`
                : 'Syntax highlighting e comentários [Doc N - Nome da Doc]'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setWordWrap((prev) => !prev)}
            disabled={!code || isLoading}
            aria-pressed={wordWrap}
            aria-label="Alternar quebra de linha"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-45 transition-colors ${
              wordWrap
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                : 'border-slate-700 bg-[#0B0F17] text-slate-300 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quebra de linha</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            disabled={!code || isLoading}
            aria-label="Copiar código"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3.5 py-2 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Copiar código</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden rounded-b-xl">
        {isLoading ? (
          <div className="space-y-2.5 p-5" aria-busy="true" aria-label="Gerando código">
            {[72, 54, 88, 63, 40, 82, 68, 91, 48, 76].map((width, idx) => (
              <div key={idx} className="flex items-center gap-4 animate-pulse">
                <div className="h-3.5 w-6 rounded bg-slate-800/80" />
                <div
                  className="h-3.5 rounded bg-slate-800"
                  style={{ width: `${width}%` }}
                />
              </div>
            ))}
          </div>
        ) : !code ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center">
            <Code2 className="mb-3 h-7 w-7 text-slate-500" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-200">
              Aguardando geração de código
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              O código gerado aparecerá aqui com syntax highlighting e comentários didáticos
              numerados como{' '}
              <code className="text-sky-300">{'// [Doc 1 - Nome da Doc]: ...'}</code> ligados à
              coluna da esquerda.
            </p>
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            data-testid="code-viewer"
            className="max-h-[680px] overflow-auto py-3 font-mono text-[13px] leading-6"
          >
            <div className={wordWrap ? 'w-full' : 'min-w-max'}>
              {highlightedLines.map((htmlLine, idx) => {
                const lineNumber = idx + 1;
                const docRefs = lineToDocs[lineNumber] ?? [];
                const isHighlightedRow =
                  selectedDocIndex !== null && docRefs.includes(selectedDocIndex);

                return (
                  <div
                    key={lineNumber}
                    ref={(el) => {
                      lineRefs.current[lineNumber] = el;
                    }}
                    className={`group flex items-start justify-between gap-3 px-4 py-0.5 transition-colors ${
                      isHighlightedRow
                        ? 'bg-sky-500/15'
                        : docRefs.length > 0
                          ? 'bg-slate-800/25 hover:bg-slate-800/45'
                          : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <span className="w-7 shrink-0 select-none text-right text-xs leading-6 tabular-nums text-slate-600">
                        {lineNumber}
                      </span>
                      <pre
                        className={`m-0 min-w-0 flex-1 font-mono text-[13px] leading-6 ${
                          wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                        }`}
                      >
                        <code
                          className="hljs"
                          dangerouslySetInnerHTML={{
                            __html: htmlLine.length > 0 ? htmlLine : '&nbsp;',
                          }}
                        />
                      </pre>
                    </div>

                    {docRefs.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                        {docRefs.map((docNum) => (
                          <button
                            key={docNum}
                            type="button"
                            onClick={() => onSelectDoc(docNum)}
                            aria-label={`Ir para Documentação ${docNum}`}
                            className={`rounded px-1.5 py-0.5 font-mono text-[11px] leading-4 tabular-nums whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                              selectedDocIndex === docNum
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                            }`}
                          >
                            Doc {docNum}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
