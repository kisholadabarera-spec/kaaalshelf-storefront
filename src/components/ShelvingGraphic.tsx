import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpDown } from 'lucide-react';
import type { VisualType } from '../types.ts';

interface StaticGraphicProps {
  type: VisualType;
  className?: string;
}

const VISUAL_BG: Record<VisualType, string> = {
  gondola: 'from-blue-950 via-slate-900 to-indigo-950',
  'wall-bay': 'from-slate-900 via-blue-950 to-slate-900',
  slatwall: 'from-indigo-950 via-slate-900 to-cyan-950',
  'pallet-rack': 'from-slate-900 via-amber-950/60 to-slate-900',
  shutter: 'from-zinc-900 via-slate-900 to-blue-950',
  counter: 'from-slate-900 via-emerald-950/50 to-slate-900',
};

export function ShelvingProductVisual({ type, className = '' }: StaticGraphicProps) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${VISUAL_BG[type]} border border-slate-800/40 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <svg
        viewBox="0 0 280 180"
        className="relative z-10 h-40 w-full max-w-[260px]"
        role="img"
        aria-label={`${type} shelving architectural illustration`}
      >
        {type === 'gondola' && (
          <g>
            <rect x="44" y="152" width="192" height="10" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.7" />
            <rect x="134" y="18" width="12" height="134" fill="#1e3a8a" />
            <rect x="52" y="138" width="82" height="14" rx="1" fill="#334155" />
            <rect x="146" y="138" width="82" height="14" rx="1" fill="#334155" />
            {[42, 74, 106].map((y, idx) => (
              <g key={y}>
                <rect
                  x={52 + (2 - idx) * 4}
                  y={y}
                  width={82 - (2 - idx) * 4}
                  height="7"
                  rx="1"
                  fill={idx === 0 ? '#f59e0b' : '#94a3b8'}
                />
                <rect
                  x="146"
                  y={y}
                  width={82 - (2 - idx) * 4}
                  height="7"
                  rx="1"
                  fill={idx === 0 ? '#f59e0b' : '#94a3b8'}
                />
                <rect x={60 + (2 - idx) * 4} y={y - 14} width="16" height="14" rx="1.5" fill="#38bdf8" opacity="0.85" />
                <rect x={82 + (2 - idx) * 4} y={y - 18} width="14" height="18" rx="1.5" fill="#fbbf24" opacity="0.85" />
                <rect x="156" y={y - 15} width="18" height="15" rx="1.5" fill="#34d399" opacity="0.85" />
                <rect x="180" y={y - 12} width="14" height="12" rx="1.5" fill="#e2e8f0" opacity="0.9" />
              </g>
            ))}
          </g>
        )}

        {type === 'wall-bay' && (
          <g>
            <rect x="58" y="18" width="12" height="144" rx="1" fill="#2563eb" />
            <rect x="70" y="22" width="150" height="126" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            {[46, 78, 110, 142].map((y, i) => (
              <g key={y}>
                <rect x="70" y={y} width="146" height="8" rx="1" fill={i === 0 ? '#f59e0b' : '#e2e8f0'} />
                <path d={`M70 ${y + 8} L92 ${y + 18} L70 ${y + 18} Z`} fill="#60a5fa" />
              </g>
            ))}
            <rect x="58" y="152" width="164" height="10" rx="2" fill="#0f172a" />
          </g>
        )}

        {type === 'slatwall' && (
          <g>
            <rect x="40" y="18" width="200" height="144" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
            {[38, 60, 82, 104, 126, 148].map((y) => (
              <rect key={y} x="44" y={y} width="192" height="4" fill="#64748b" />
            ))}
            <path d="M72 62 L72 78 L108 78" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M148 84 L148 100 L192 100" stroke="#38bdf8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <rect x="78" y="64" width="20" height="28" rx="2" fill="#fbbf24" />
            <rect x="156" y="86" width="24" height="30" rx="2" fill="#38bdf8" />
          </g>
        )}

        {type === 'pallet-rack' && (
          <g>
            <rect x="34" y="16" width="12" height="148" fill="#2563eb" />
            <rect x="234" y="16" width="12" height="148" fill="#2563eb" />
            <path d="M36 24 L44 44 L36 64 L44 84 L36 104 L44 124 L36 144" stroke="#93c5fd" strokeWidth="1.5" fill="none" />
            <path d="M236 24 L244 44 L236 64 L244 84 L236 104 L244 124 L236 144" stroke="#93c5fd" strokeWidth="1.5" fill="none" />
            {[46, 94, 142].map((y) => (
              <g key={y}>
                <rect x="46" y={y} width="188" height="10" rx="1" fill="#f97316" />
                <rect x="58" y={y - 24} width="76" height="22" rx="2" fill="#e2e8f0" />
                <rect x="146" y={y - 24} width="76" height="22" rx="2" fill="#cbd5e1" />
              </g>
            ))}
          </g>
        )}

        {type === 'shutter' && (
          <g>
            <rect x="38" y="16" width="204" height="26" rx="3" fill="#1e3a8a" />
            <rect x="44" y="42" width="10" height="122" fill="#334155" />
            <rect x="226" y="42" width="10" height="122" fill="#334155" />
            {[44, 58, 72, 86, 100, 114, 128, 142].map((y, idx) => (
              <g key={y}>
                <rect x="54" y={y} width="172" height="12" fill={idx % 2 === 0 ? '#94a3b8' : '#cbd5e1'} stroke="#475569" strokeWidth="0.75" />
                {idx >= 2 && idx <= 5 && (
                  <line x1="66" y1={y + 6} x2="214" y2={y + 6} stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 4" />
                )}
              </g>
            ))}
            <rect x="54" y="156" width="172" height="8" fill="#f59e0b" />
          </g>
        )}

        {type === 'counter' && (
          <g>
            <rect x="40" y="64" width="200" height="96" rx="3" fill="#1e3a8a" />
            <rect x="34" y="56" width="212" height="10" rx="2" fill="#f59e0b" />
            <rect x="56" y="78" width="168" height="68" rx="2" fill="#0f172a" />
            <rect x="70" y="34" width="44" height="22" rx="2" fill="#334155" />
            <rect x="74" y="38" width="36" height="14" rx="1" fill="#38bdf8" />
            <rect x="166" y="88" width="46" height="20" rx="1" fill="#334155" />
            <circle cx="189" cy="98" r="2.5" fill="#34d399" />
          </g>
        )}
      </svg>
    </div>
  );
}

export type BuilderFinish = 'navy' | 'anthracite' | 'cream' | 'galvanised';

interface InteractiveBayProps {
  systemType: 'gondola' | 'slatwall' | 'pallet-rack' | 'shutter';
  onChangeSystem: (t: 'gondola' | 'slatwall' | 'pallet-rack' | 'shutter') => void;
  bays: number;
  onChangeBays: (n: number) => void;
  levels: number;
  onChangeLevels: (n: number) => void;
  finish: BuilderFinish;
  onChangeFinish: (f: BuilderFinish) => void;
  onAddConfigured: () => void;
  currencySymbol: string;
}

const FINISH_COLORS: Record<
  BuilderFinish,
  { frame: string; shelf: string; back: string; accent: string; swatch: string; label: string }
> = {
  navy: {
    frame: '#1e3a8a',
    shelf: '#3b82f6',
    back: '#dbeafe',
    accent: '#f59e0b',
    swatch: '#1e3a8a',
    label: 'Royal Navy RAL 5002',
  },
  anthracite: {
    frame: '#1e293b',
    shelf: '#64748b',
    back: '#cbd5e1',
    accent: '#f59e0b',
    swatch: '#1e293b',
    label: 'Anthracite RAL 7016',
  },
  cream: {
    frame: '#334155',
    shelf: '#f1f5f9',
    back: '#fef3c7',
    accent: '#ea580c',
    swatch: '#fef3c7',
    label: 'Heritage Cream RAL 9001',
  },
  galvanised: {
    frame: '#2563eb',
    shelf: '#f97316',
    back: '#e2e8f0',
    accent: '#f97316',
    swatch: '#f97316',
    label: 'Galvanised & Safety Orange',
  },
};

const BASE_PRICES = {
  gondola: 248,
  slatwall: 118,
  'pallet-rack': 415,
  shutter: 890,
};

export function InteractiveBayConfigurator({
  systemType,
  onChangeSystem,
  bays,
  onChangeBays,
  levels,
  onChangeLevels,
  finish,
  onChangeFinish,
  onAddConfigured,
  currencySymbol,
}: InteractiveBayProps) {
  const [shutterRaised, setShutterRaised] = useState(false);
  const palette = FINISH_COLORS[finish];
  const unitPrice = BASE_PRICES[systemType] + Math.max(0, levels - 4) * 24;
  const totalPrice = unitPrice * bays;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
            Live UK Bay Studio
          </span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            50mm Euro Pitch · {bays} Bays × {levels} Levels
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1">
          {(
            [
              ['gondola', 'Gondola'],
              ['slatwall', 'Slatwall'],
              ['pallet-rack', 'Pallet Rack'],
              ['shutter', 'Shutter'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeSystem(key)}
              className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                systemType === key
                  ? 'bg-blue-950 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Interactive Stage */}
      <div className="relative my-4 flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl border border-blue-900/20 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(96,165,250,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(96,165,250,0.2) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {systemType === 'shutter' && (
          <button
            type="button"
            onClick={() => setShutterRaised((v) => !v)}
            className="absolute right-3 top-3 z-20 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-slate-950 shadow-sm transition-transform active:scale-95"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{shutterRaised ? 'Close Shutter' : 'Test Roll Up'}</span>
          </button>
        )}

        <svg viewBox="0 0 380 200" className="relative z-10 h-48 w-full max-w-[360px]">
          {Array.from({ length: bays }).map((_, bayIdx) => {
            const bayW = Math.min(92, 300 / bays);
            const startX = 190 - (bays * bayW) / 2 + bayIdx * bayW;

            if (systemType === 'shutter') {
              const visibleSlats = shutterRaised ? 2 : levels + 4;
              return (
                <motion.g
                  key={`shutter-${bayIdx}`}
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: bayIdx * 0.06 }}
                >
                  <rect x={startX + 4} y="16" width={bayW - 8} height="22" rx="2" fill={palette.frame} />
                  <rect x={startX + 6} y="38" width="6" height="138" fill="#475569" />
                  <rect x={startX + bayW - 12} y="38" width="6" height="138" fill="#475569" />
                  {Array.from({ length: levels + 4 }).map((__, sIdx) => (
                    <motion.rect
                      key={sIdx}
                      x={startX + 12}
                      y={42 + sIdx * 13}
                      width={bayW - 24}
                      height="10.5"
                      fill={sIdx % 2 === 0 ? '#cbd5e1' : '#94a3b8'}
                      stroke="#334155"
                      strokeWidth="0.6"
                      animate={{
                        opacity: sIdx < visibleSlats ? 1 : 0,
                        y: shutterRaised ? -sIdx * 8 : 0,
                      }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                  <motion.rect
                    x={startX + 12}
                    y={42 + visibleSlats * 13}
                    width={bayW - 24}
                    height="7"
                    fill={palette.accent}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.35 }}
                  />
                </motion.g>
              );
            }

            if (systemType === 'slatwall') {
              return (
                <motion.g
                  key={`slat-${bayIdx}`}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, delay: bayIdx * 0.05 }}
                >
                  <rect
                    x={startX + 4}
                    y="20"
                    width={bayW - 8}
                    height="154"
                    rx="3"
                    fill={palette.frame}
                    stroke="#60a5fa"
                    strokeWidth="0.8"
                  />
                  {Array.from({ length: levels + 2 }).map((__, rowIdx) => (
                    <motion.line
                      key={rowIdx}
                      x1={startX + 7}
                      y1={36 + rowIdx * 20}
                      x2={startX + bayW - 7}
                      y2={36 + rowIdx * 20}
                      stroke={palette.accent}
                      strokeWidth="2.5"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.25, delay: rowIdx * 0.04 }}
                    />
                  ))}
                </motion.g>
              );
            }

            return (
              <motion.g
                key={`bay-${bayIdx}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22, delay: bayIdx * 0.06 }}
              >
                <rect x={startX + 4} y="22" width="7" height="148" fill={palette.frame} />
                <rect x={startX + bayW - 11} y="22" width="7" height="148" fill={palette.frame} />
                <rect x={startX + 11} y="26" width={bayW - 22} height="136" fill={palette.back} opacity="0.28" />
                {Array.from({ length: levels }).map((__, lvlIdx) => {
                  const yPos = 156 - lvlIdx * (120 / Math.max(1, levels - 1));
                  return (
                    <motion.rect
                      key={lvlIdx}
                      x={startX + 9}
                      y={yPos}
                      width={bayW - 18}
                      height="7.5"
                      rx="1"
                      fill={
                        systemType === 'pallet-rack' || lvlIdx === levels - 1
                          ? palette.accent
                          : palette.shelf
                      }
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: lvlIdx * 0.05 }}
                    />
                  );
                })}
                <rect x={startX + 2} y="166" width={bayW - 4} height="8" rx="1.5" fill="#0f172a" stroke="#60a5fa" strokeWidth="0.6" />
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* Controls */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
            <span className="text-xs font-medium text-slate-600">Bays</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeBays(Math.max(1, bays - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                aria-label="Decrease bays"
              >
                -
              </button>
              <span className="w-5 text-center font-mono text-sm font-semibold tabular-nums">
                {bays}
              </span>
              <button
                type="button"
                onClick={() => onChangeBays(Math.min(6, bays + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                aria-label="Increase bays"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
            <span className="text-xs font-medium text-slate-600">Levels</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeLevels(Math.max(3, levels - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                aria-label="Decrease levels"
              >
                -
              </button>
              <span className="w-5 text-center font-mono text-sm font-semibold tabular-nums">
                {levels}
              </span>
              <button
                type="button"
                onClick={() => onChangeLevels(Math.min(6, levels + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                aria-label="Increase levels"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            {(Object.keys(FINISH_COLORS) as BuilderFinish[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeFinish(key)}
                title={FINISH_COLORS[key].label}
                className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                  finish === key ? 'scale-110 border-amber-500 ring-2 ring-amber-500/30' : 'border-slate-300'
                }`}
                style={{ backgroundColor: FINISH_COLORS[key].swatch }}
                aria-label={`Select ${FINISH_COLORS[key].label}`}
              />
            ))}
            <span className="text-xs font-medium text-slate-600">{palette.label}</span>
          </div>

          <button
            type="button"
            onClick={onAddConfigured}
            className="min-h-[44px] w-full sm:w-auto rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-all hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Add Run · {currencySymbol}
            {totalPrice.toLocaleString('en-GB')}
          </button>
        </div>
      </div>
    </div>
  );
}
