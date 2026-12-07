import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Leaf, Sprout, X } from 'lucide-react';
import { HealthStatus, SvgSpecimenKind, ToastNotification } from '../types/plant';

interface PlantVisualProps {
  imageUrl?: string;
  specimenKind?: SvgSpecimenKind;
  alt: string;
  className?: string;
}

function BotanicalSpecimenSvg({ kind = 'pothos' }: { kind?: SvgSpecimenKind }) {
  const palette: Record<SvgSpecimenKind, { bg: string; leaf1: string; leaf2: string; pot: string }> = {
    pothos: { bg: '#EBF2EC', leaf1: '#1F7A4C', leaf2: '#4BA472', pot: '#D6CFC2' },
    'zz-plant': { bg: '#E7EFEA', leaf1: '#155136', leaf2: '#2B7D54', pot: '#36433C' },
    'peace-lily': { bg: '#EDF3EF', leaf1: '#1C623F', leaf2: '#F6F7F2', pot: '#DDD6CA' },
    'boston-fern': { bg: '#EAF2EA', leaf1: '#237A4B', leaf2: '#55A875', pot: '#B9886B' },
    'aloe-vera': { bg: '#EEF3EC', leaf1: '#3C8862', leaf2: '#71B48C', pot: '#C7A287' },
    'rubber-tree': { bg: '#ECEFE9', leaf1: '#204E3A', leaf2: '#5E3843', pot: '#454A46' },
  };

  const c = palette[kind];

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#EAF1EC] dark:bg-[#14221B]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 240" className="h-full w-full">
        <defs>
          <radialGradient id={`glow-${kind}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={c.leaf2} stopOpacity="0.16" />
            <stop offset="100%" stopColor={c.bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill={`url(#glow-${kind})`} />
        <line x1="40" y1="196" x2="280" y2="196" stroke="#1F7A4C" strokeOpacity="0.18" strokeWidth="1.5" />
        {/* Planter */}
        <path d="M124 146 L196 146 L186 196 L134 196 Z" fill={c.pot} />
        <rect x="120" y="139" width="80" height="9" rx="3" fill={c.pot} opacity="0.9" />
        {/* Botanical foliage silhouette */}
        {kind === 'aloe-vera' ? (
          <g>
            <path d="M160 139 C150 95 148 64 160 44 C172 64 170 95 160 139 Z" fill={c.leaf1} />
            <path d="M154 139 C132 104 118 82 110 66 C132 78 144 104 156 139 Z" fill={c.leaf2} />
            <path d="M166 139 C188 104 202 82 210 66 C188 78 176 104 164 139 Z" fill={c.leaf2} />
            <path d="M148 139 C118 118 96 108 86 100 C112 106 132 120 150 139 Z" fill={c.leaf1} opacity="0.9" />
            <path d="M172 139 C202 118 224 108 234 100 C208 106 188 120 170 139 Z" fill={c.leaf1} opacity="0.9" />
          </g>
        ) : kind === 'peace-lily' ? (
          <g>
            <path d="M160 139 C130 110 105 84 96 58 C126 68 148 100 160 139 Z" fill={c.leaf1} />
            <path d="M160 139 C190 110 215 84 224 58 C194 68 172 100 160 139 Z" fill={c.leaf1} />
            <path d="M160 139 L160 66" stroke={c.leaf1} strokeWidth="2.5" />
            <path d="M160 44 C146 58 148 80 160 84 C172 80 174 58 160 44 Z" fill={c.leaf2} stroke="#CBD5CC" strokeWidth="1" />
            <ellipse cx="160" cy="67" rx="3" ry="10" fill="#E6C66A" />
          </g>
        ) : kind === 'boston-fern' ? (
          <g stroke={c.leaf1} strokeWidth="2" fill="none">
            <path d="M160 139 Q130 90 92 78" />
            <path d="M160 139 Q190 90 228 78" />
            <path d="M160 139 Q142 80 124 44" />
            <path d="M160 139 Q178 80 196 44" />
            <path d="M160 139 Q120 112 78 118" />
            <path d="M160 139 Q200 112 242 118" />
            <circle cx="110" cy="84" r="9" fill={c.leaf2} stroke="none" opacity="0.85" />
            <circle cx="132" cy="64" r="10" fill={c.leaf1} stroke="none" opacity="0.85" />
            <circle cx="188" cy="64" r="10" fill={c.leaf1} stroke="none" opacity="0.85" />
            <circle cx="210" cy="84" r="9" fill={c.leaf2} stroke="none" opacity="0.85" />
            <circle cx="160" cy="70" r="11" fill={c.leaf2} stroke="none" opacity="0.9" />
          </g>
        ) : (
          <g>
            <path d="M160 139 C155 104 148 76 160 48 C172 76 165 104 160 139 Z" fill={c.leaf1} />
            <path d="M156 139 C125 112 104 98 92 78 C118 76 144 96 158 139 Z" fill={c.leaf2} />
            <path d="M164 139 C195 112 216 98 228 78 C202 76 176 96 162 139 Z" fill={c.leaf1} />
            <ellipse cx="122" cy="88" rx="18" ry="11" transform="rotate(-24 122 88)" fill={c.leaf1} opacity="0.92" />
            <ellipse cx="198" cy="88" rx="18" ry="11" transform="rotate(24 198 88)" fill={c.leaf2} opacity="0.92" />
          </g>
        )}
      </svg>
      <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 text-[11px] font-medium text-[#2A5740]/75 dark:text-[#A3B8AC]/80">
        <Sprout className="h-3.5 w-3.5" />
        <span>Botanical Plate</span>
      </div>
    </div>
  );
}

export function PlantVisual({ imageUrl, specimenKind, alt, className = '' }: PlantVisualProps) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    if (specimenKind) {
      return (
        <div className={`overflow-hidden ${className}`}>
          <BotanicalSpecimenSvg kind={specimenKind} />
        </div>
      );
    }
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#E9F0EA] text-[#1F7A4C] dark:bg-[#14221B] dark:text-[#6EE7B7] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="h-8 w-8 opacity-75" />
        <span className="max-w-[16ch] truncate px-2 text-center text-xs font-medium opacity-80">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function HealthStatusLabel({ status }: { status: HealthStatus }) {
  if (status === 'Healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16803C] dark:text-[#4ADE80]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Thriving</span>
      </span>
    );
  }
  if (status === 'Needs Attention') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>Needs Attention</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span>Critical Care</span>
    </span>
  );
}

export function RadialHealthGauge({ score, size = 104 }: { score: number; size?: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? '#16A34A' : clamped >= 65 ? '#D97706' : '#DC2626';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#E3EAE4] dark:text-[#1F3027]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono-data text-xl font-semibold tracking-tight text-[#111E17] dark:text-[#EEF3EE]">
          {clamped}
        </span>
        <span className="text-[11px] font-medium text-[#54685C] dark:text-[#96ACA0]">/ 100</span>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-[#DDE4DC] bg-white p-5 dark:border-[#213229] dark:bg-[#121D17]">
      <div className="h-44 w-full rounded-xl bg-[#E8EFE9] dark:bg-[#1B2B22]" />
      <div className="mt-4 h-5 w-2/3 rounded bg-[#E8EFE9] dark:bg-[#1B2B22]" />
      <div className="mt-2 h-4 w-1/2 rounded bg-[#E8EFE9] dark:bg-[#1B2B22]" />
      <div className="mt-4 flex gap-3">
        <div className="h-9 flex-1 rounded-lg bg-[#E8EFE9] dark:bg-[#1B2B22]" />
        <div className="h-9 w-20 rounded-lg bg-[#E8EFE9] dark:bg-[#1B2B22]" />
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-20 left-4 z-50 flex max-w-sm flex-col gap-2 sm:bottom-6 sm:left-6"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#D4DFD5] bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md dark:border-[#273B30] dark:bg-[#15231C]/95"
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A] dark:text-[#4ADE80]" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A4C] dark:text-[#34D399]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">{toast.title}</p>
            {toast.message && (
              <p className="mt-0.5 text-xs text-[#54685C] dark:text-[#A3B8AC]">{toast.message}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-[#63786B] hover:bg-[#EEF3EE] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:bg-[#1D2E25] dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
