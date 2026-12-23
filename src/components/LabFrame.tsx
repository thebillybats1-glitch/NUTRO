import type { ReactNode } from 'react';

interface LabFrameProps {
  id: string;
  frameNumber: string;
  label: string;
  metaRight: ReactNode;
  children: ReactNode;
}

/**
 * Signature dashed analytical-bench frame container with glowing indicator dot,
 * monospace header strip, and graduated .lab-ruler-ticks below the header.
 */
export function LabFrame({
  id,
  frameNumber,
  label,
  metaRight,
  children,
}: LabFrameProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-8">
      <div className="lab-frame relative rounded-2xl overflow-hidden">
        {/* Top Dashed Frame Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[var(--line)] px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            />
            <span
              id={`${id}-heading`}
              className="font-mono text-[11px] sm:text-xs tracking-[0.11em] uppercase text-[var(--fg-muted)]"
            >
              Frame {frameNumber} ·{' '}
              <span className="text-[var(--fg)] font-medium">{label}</span>
            </span>
          </div>
          <div className="font-mono text-[11px] tracking-wide text-[var(--fg-subtle)]">
            {metaRight}
          </div>
        </div>

        {/* Graduated Analytical Ruler Ticks */}
        <div
          className="lab-ruler-ticks h-2.5 w-full opacity-75"
          aria-hidden="true"
        />

        {/* Frame Body */}
        <div className="px-4 pb-6 pt-4 md:px-7 md:pb-7 md:pt-5">{children}</div>
      </div>
    </section>
  );
}
