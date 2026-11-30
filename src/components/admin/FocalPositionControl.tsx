import type { MouseEvent } from 'react';
import { Crosshair } from 'lucide-react';

export const FOCAL_PRESETS: { label: string; value: string }[] = [
  { label: 'Top', value: 'center top' },
  { label: '25%', value: 'center 25%' },
  { label: 'Center', value: 'center center' },
  { label: '75%', value: 'center 75%' },
  { label: 'Bottom', value: 'center bottom' },
];

const inputCls =
  'w-full border border-white/15 bg-black px-3.5 py-2.5 text-xs text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand';

export function computeFocalPositionFromClick(event: MouseEvent<HTMLElement>): string | null {
  const rect = event.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const xPct = Math.max(0, Math.min(100, Math.round(((event.clientX - rect.left) / rect.width) * 100)));
  const yPct = Math.max(0, Math.min(100, Math.round(((event.clientY - rect.top) / rect.height) * 100)));
  return `${xPct}% ${yPct}%`;
}

type FocalBadgeProps = {
  position?: string;
};

export function FocalBadge({ position }: FocalBadgeProps) {
  return (
    <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 bg-black/75 px-2 py-1 font-mono text-[9px] text-white/80 opacity-85 transition-opacity group-hover:opacity-100">
      <Crosshair className="h-2.5 w-2.5 text-brand" />
      {position?.trim() || 'center center'}
    </span>
  );
}

type FocalPositionControlProps = {
  value?: string;
  onChange: (next: string) => void;
  label?: string;
  compact?: boolean;
};

export function FocalPositionControl({
  value,
  onChange,
  label = 'Focal Position (or click preview)',
  compact = false,
}: FocalPositionControlProps) {
  const current = (value || 'center center').trim();

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
          {label}
        </span>
        <div className="flex flex-wrap gap-1">
          {FOCAL_PRESETS.map((preset) => {
            const active = current === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => onChange(preset.value)}
                className={`cursor-pointer border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? 'border-brand bg-brand font-semibold text-black'
                    : 'border-white/15 text-white/55 hover:border-brand/60 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
      <input
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="center center (e.g. center 25% or 50% 30%)"
        className={compact ? `${inputCls} !py-2` : inputCls}
      />
    </div>
  );
}
