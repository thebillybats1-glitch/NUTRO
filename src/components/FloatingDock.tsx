import { ArrowUpRight, FlaskConical, Github, SlidersHorizontal } from 'lucide-react';

export type IndicatorId = 'copper' | 'sodium' | 'phenol';

export const INDICATOR_META: Record<
  IndicatorId,
  { symbol: string; name: string }
> = {
  copper: { symbol: 'Cu²⁺', name: 'Copper Cyan' },
  sodium: { symbol: 'Na⁺', name: 'Sodium Gold' },
  phenol: { symbol: 'Ph', name: 'Phenolphthalein' },
};

export const GITHUB_URL = 'https://github.com/thebillybats1-glitch/NUTRO';

interface FloatingDockProps {
  activeSection: string;
  indicator: IndicatorId;
  overrideCount: number;
  onCycleIndicator: () => void;
  onOpenPola: () => void;
}

const NAV_ITEMS = [
  { id: 'bench', label: 'Bench' },
  { id: 'nutrients', label: 'Assay' },
  { id: 'meals', label: 'Meals' },
  { id: 'ledger', label: 'Ledger' },
];

export function FloatingDock({
  activeSection,
  indicator,
  overrideCount,
  onCycleIndicator,
  onOpenPola,
}: FloatingDockProps) {
  const ind = INDICATOR_META[indicator];

  return (
    <nav
      aria-label="Analytical Bench Dock"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)]"
    >
      <div
        className="flex items-center gap-1 rounded-full border border-[var(--line-strong)] px-2 py-1.5 backdrop-blur-md shadow-[0_18px_40px_-10px_rgba(0,0,0,0.95)]"
        style={{ backgroundColor: 'var(--dock-bg)' }}
      >
        {/* Section jump links */}
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                isActive
                  ? 'btn-accent font-semibold'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {item.label}
            </a>
          );
        })}

        <div className="mx-1 h-4 w-px bg-[var(--line-strong)]" />

        {/* Local Pola trigger */}
        <button
          type="button"
          onClick={onOpenPola}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-black/70 px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg-muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)] transition cursor-pointer whitespace-nowrap"
          title="Override local Pola prices"
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span className="hidden sm:inline">Pola</span>
          {overrideCount > 0 && (
            <span
              className="rounded-full px-1.5 py-0.25 text-[10px] font-bold"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              {overrideCount}
            </span>
          )}
        </button>

        {/* Chemistry Indicator Cycle Pill (Press P) */}
        <button
          type="button"
          onClick={onCycleIndicator}
          title={`Switch flame/pH indicator accent (Press P) — Current: ${ind.name}`}
          className="pill-accent-soft inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono text-[11px] font-semibold transition hover:brightness-110 cursor-pointer whitespace-nowrap"
        >
          <FlaskConical className="h-3 w-3" />
          <span>{ind.symbol}</span>
        </button>

        {/* GitHub Repository Link */}
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          title="View NUTRO on GitHub"
          className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-black/70 px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg-muted)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition whitespace-nowrap"
        >
          <Github className="h-3 w-3" />
          <span>GitHub</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </nav>
  );
}
