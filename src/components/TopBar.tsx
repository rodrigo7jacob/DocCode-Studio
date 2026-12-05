interface TopBarProps {
  hasResult: boolean;
  isLoading: boolean;
  onLoadDemo: () => void;
  onNewQuery: () => void;
}

export function TopBar({
  hasResult,
  isLoading,
  onLoadDemo,
  onNewQuery,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#studio"
          className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          DocCode Studio
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
        >
          <a
            href="#studio"
            className="whitespace-nowrap shrink-0 hover:text-slate-100 hover:underline underline-offset-4 transition-colors"
          >
            Estúdio
          </a>
          <a
            href="#presets"
            className="whitespace-nowrap shrink-0 hover:text-slate-100 hover:underline underline-offset-4 transition-colors"
          >
            Exemplos
          </a>
          <a
            href="#docs-column"
            className="whitespace-nowrap shrink-0 hover:text-slate-100 hover:underline underline-offset-4 transition-colors"
          >
            Documentações
          </a>
          <a
            href="#code-column"
            className="whitespace-nowrap shrink-0 hover:text-slate-100 hover:underline underline-offset-4 transition-colors"
          >
            Código
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {hasResult ? (
            <button
              type="button"
              onClick={onNewQuery}
              disabled={isLoading}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-50 transition-colors"
            >
              Nova consulta
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadDemo}
              disabled={isLoading}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-50 transition-colors"
            >
              Carregar exemplo
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
