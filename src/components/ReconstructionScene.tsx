import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const GRID = 5;
const TILE_W = 36;
const TILE_H = 20;
const ORIGIN = { x: 200, y: 112 };

// ارتفاع كل مبنى بعد الإعمار (0 = حديقة)
const HEIGHTS = [
  [62, 44, 78, 36, 52],
  [40, 92, 0, 58, 34],
  [74, 0, 108, 46, 66],
  [32, 56, 42, 0, 48],
  [50, 30, 64, 38, 26],
];

const point = (gx: number, gy: number, z = 0) =>
  `${ORIGIN.x + (gx - gy) * TILE_W} ${ORIGIN.y + (gx + gy) * TILE_H - z}`;

const face = (points: string[]) => `M ${points.join(' L ')} Z`;

function buildingPaths(gx: number, gy: number, [a, b, c, d]: number[]) {
  const x = gx + 0.12;
  const y = gy + 0.12;
  const s = 0.76;
  return {
    left: face([point(x, y + s), point(x + s, y + s), point(x + s, y + s, c), point(x, y + s, d)]),
    right: face([point(x + s, y + s), point(x + s, y), point(x + s, y, b), point(x + s, y + s, c)]),
    top: face([point(x, y, a), point(x + s, y, b), point(x + s, y + s, c), point(x, y + s, d)]),
  };
}

// قمم مكسّرة وغير متساوية لحالة الضرر
const damagedHeights = (h: number, seed: number) =>
  [0.45, 0.14, 0.3, 0.08].map((_, i, all) => Math.round(h * all[(i + seed) % 4]));

const CELLS = Array.from({ length: GRID * GRID }, (_, i) => ({
  gx: i % GRID,
  gy: Math.floor(i / GRID),
})).sort((p, q) => p.gx + p.gy - (q.gx + q.gy));

const STAGES = {
  damaged: { label: 'رصد الأضرار من الفضاء', color: '#E0714A' },
  rebuilt: { label: 'خطة الإعمار جاهزة', color: '#A9BC7E' },
};

export default function ReconstructionScene() {
  const reduce = useReducedMotion();
  const [rebuilt, setRebuilt] = useState(false);

  useEffect(() => {
    if (reduce) {
      setRebuilt(true);
      return;
    }
    const id = window.setTimeout(() => setRebuilt((v) => !v), rebuilt ? 5500 : 3200);
    return () => window.clearTimeout(id);
  }, [rebuilt, reduce]);

  const stage = rebuilt ? STAGES.rebuilt : STAGES.damaged;

  return (
    <div className="relative w-full max-w-xl mx-auto">
      <svg viewBox="0 0 400 340" className="w-full overflow-visible" aria-hidden="true">
        {/* مدار القمر الصناعي */}
        <ellipse cx="200" cy="150" rx="196" ry="70" fill="none" stroke="#E8D5B7" strokeOpacity="0.18" strokeDasharray="3 7" />
        {!reduce && (
          <circle r="4" fill="#F2B35E">
            <animateMotion dur="11s" repeatCount="indefinite" path="M 4 150 a 196 70 0 1 0 392 0 a 196 70 0 1 0 -392 0" />
          </circle>
        )}

        {/* قاعدة المدينة */}
        <path
          d={face([point(0, 0), point(GRID, 0), point(GRID, GRID), point(0, GRID)])}
          fill="#3A261C"
          stroke="#D97706"
          strokeOpacity="0.5"
        />

        {CELLS.map(({ gx, gy }) => {
          const h = HEIGHTS[gy][gx];
          const delay = rebuilt ? (gx + gy) * 0.14 : (8 - gx - gy) * 0.04;
          const transition = { type: 'spring' as const, stiffness: 90, damping: 13, delay };

          if (h === 0) {
            const park = buildingPaths(gx, gy, [3, 3, 3, 3]);
            return (
              <motion.path
                key={`${gx}-${gy}`}
                d={park.top}
                initial={false}
                animate={{ fill: rebuilt ? '#7A8B5A' : '#4A362A' }}
                transition={{ duration: 0.6, delay }}
              />
            );
          }

          const now = buildingPaths(gx, gy, rebuilt ? [h, h, h, h] : damagedHeights(h, gx * 3 + gy));
          const ghost = buildingPaths(gx, gy, [h, h, h, h]);
          const accent = (gx + gy) % 3 === 0;
          const colors = rebuilt
            ? accent
              ? ['#9C4524', '#C2622F', '#EE9A55']
              : ['#A98B68', '#D2B48C', '#F1E0C3']
            : ['#4B3A30', '#5E4A3D', '#7A6353'];

          return (
            <g key={`${gx}-${gy}`}>
              {(['left', 'right', 'top'] as const).map((side, i) => (
                <motion.path
                  key={side}
                  initial={false}
                  animate={{ d: now[side], fill: colors[i] }}
                  transition={{ d: transition, fill: { duration: 0.5, delay } }}
                  stroke="#2A1B14"
                  strokeWidth="0.6"
                />
              ))}
              {/* المخطط الهندسي للمبنى المقترح */}
              <motion.path
                d={ghost.top}
                fill="none"
                stroke="#F2B35E"
                strokeDasharray="2 3"
                initial={false}
                animate={{ opacity: rebuilt ? 0 : [0, 0.8, 0.35] }}
                transition={{ duration: 1.8, delay: 0.6 + (gx + gy) * 0.12 }}
              />
            </g>
          );
        })}

        {/* شعاع المسح */}
        {!reduce && (
          <motion.g
            animate={{ y: [0, 200, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="10" y="40" width="380" height="26" fill="url(#beam)" />
            <line x1="10" y1="66" x2="390" y2="66" stroke="#FFD08A" strokeWidth="1.2" />
          </motion.g>
        )}
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2B35E" stopOpacity="0" />
            <stop offset="1" stopColor="#F2B35E" stopOpacity="0.28" />
          </linearGradient>
        </defs>
      </svg>

      <div className="mt-4 flex justify-center h-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={stage.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm font-bold text-[#F6EFE4] backdrop-blur"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full opacity-75" style={{ background: stage.color }} />
              <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: stage.color }} />
            </span>
            {stage.label}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}