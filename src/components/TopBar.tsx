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
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        {/* Brand & Subtitle */}
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
          <h1 className="font-display text-lg font-semibold leading-none tracking-tight text-[var(--fg)] whitespace-nowrap text-balance">
            NUTRO LK
          </h1>
          <p className="text-[13px] leading-5 text-[var(--muted)] text-balance">
            Bioavailability-aware Sri Lankan meal optimizer
          </p>
        </div>

        {/* Quiet Signature Readout & Utility Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 pr-1 sm:px-2 py-1 font-mono text-[11px] sm:text-xs text-[var(--muted)] tabular-nums whitespace-nowrap"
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
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 sm:gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 sm:px-3 text-xs font-medium text-[var(--fg)] transition-colors duration-150 hover:border-[var(--line-strong)] hover:bg-[var(--surface-soft)] active:scale-[0.98] whitespace-nowrap"
          >
            <SlidersHorizontal
              aria-hidden="true"
              strokeWidth={1.5}
              className="h-4 w-4 shrink-0 text-[var(--muted)]"
            />
            <span>Pola prices</span>
            {overrideCount > 0 && (
              <span className="font-mono text-xs font-medium text-[var(--bio-green)] tabular-nums">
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
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 sm:gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 sm:px-3 text-xs font-medium text-[var(--fg)] transition-colors duration-150 hover:border-[var(--line-strong)] hover:bg-[var(--surface-soft)] active:scale-[0.98] whitespace-nowrap"
          >
            {theme === 'light' ? (
              <>
                <Moon
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="h-4 w-4 shrink-0 text-[var(--muted)]"
                />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="h-4 w-4 shrink-0 text-[var(--muted)]"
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
