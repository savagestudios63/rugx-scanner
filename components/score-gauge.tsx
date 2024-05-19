"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  score: number;
  grade: string;
  size?: number;
}

function colorFor(score: number): string {
  if (score >= 85) return "#14F195";
  if (score >= 55) return "#FACC15";
  return "#EF4444";
}

export function ScoreGauge({ score, grade, size = 220 }: Props) {
  const ref = useRef<SVGCircleElement>(null);
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = animated;
    const to = score;
    const duration = 800;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimated(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const r = size / 2 - 16;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, animated));
  const dash = (pct / 100) * c;
  const col = colorFor(animated);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#1a1a1a"
          strokeWidth={12}
          fill="none"
        />
        <circle
          ref={ref}
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={col}
          strokeWidth={12}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${dash} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ filter: `drop-shadow(0 0 8px ${col}66)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="mono text-5xl font-semibold" style={{ color: col }}>
          {Math.round(animated)}
        </div>
        <div className="text-xs text-muted mt-1 tracking-widest">
          GRADE {grade}
        </div>
      </div>
    </div>
  );
}
