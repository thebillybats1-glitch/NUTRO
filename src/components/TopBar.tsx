import { Moon, SlidersHorizontal, Sun } from 'lucide-react';

export type ThemeMode = 'light' | 'dark';

export interface TopBarProps {
  theme: ThemeMode;
  isSolving: boolean;
  solveTimeMs: number | null;
  overrideCount: number;
  drawerOpen: boolean;
  onToggleTheme: () => void;
  onOpenPola: () => void;
}

export function TopBar({
  theme,
  isSolving,
  solveTimeMs,
  overrideCount,
  drawerOpen,
  onToggleTheme,
  onOpenPola,
}: TopBarProps) {
  const solverLabel = isSolving
    ? 'HiGHS WASM · Solving'
    : solveTimeMs !== null
      ? `HiGHS WASM · ${Math.max(1, Math.round(solveTimeMs))} ms`
      : 'HiGHS WASM';

  return (
    <header className="border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        {/* Brand & Subtitle */}
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2.5">
          <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-[var(--fg)] whitespace-nowrap text-balance sm:text-xl">
            NUTRO LK
          </h1>
          <p className="text-xs leading-snug text-[var(--muted)] text-balance">
            Bioavailability-Aware Sri Lankan Meal Optimizer
          </p>
        </div>

        {/* Status & Utility Actions */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span
            role="status"
            aria-live="polite"
            className="pill-bio-green inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium leading-none tabular-nums whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--bio-green)] ${
                isSolving ? 'animate-pulse' : ''
              }`}
            />
            <span>{solverLabel}</span>
          </span>

          <button
            type="button"
            onClick={onOpenPola}
            aria-expanded={drawerOpen}
            aria-controls="pola-override-drawer"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--line-strong)] hover:bg-[var(--surface-soft)] whitespace-nowrap"
          >
            <SlidersHorizontal
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]"
            />
            <span>Pola Prices</span>
            {overrideCount > 0 && (
              <span className="pill-bio-green inline-flex items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums">
                {overrideCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--line-strong)] hover:bg-[var(--surface-soft)] whitespace-nowrap"
          >
            {theme === 'light' ? (
              <>
                <Moon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]"
                />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]"
                />
                <span>Light</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
