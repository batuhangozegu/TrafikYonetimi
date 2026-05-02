// src/components/ui/CircularGauge.tsx
// SVG-based circular progress gauge used in VideoDetail StatsPanel.

import React from 'react';

interface Props {
  value: number;
  max: number;
  unit: string;
  label: string;
  color?: string;
  size?: number;
}

export function CircularGauge({
  value,
  max,
  unit,
  label,
  color = '#3b82f6',
  size = 120,
}: Props) {
  const pct = Math.min(1, value / max);
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dashArray = pct * circumference;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox="0 0 100 100">
        {/* Background track */}
        <circle
          cx="50" cy="50" r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="7"
        />
        {/* Progress arc — rotated -90deg so 0% starts at top */}
        <circle
          cx="50" cy="50" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeDasharray={`${dashArray} ${circumference}`}
          strokeLinecap="round"
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: 'center',
            transition: 'stroke-dasharray 0.8s ease-out',
          }}
        />
        {/* Value */}
        <text
          x="50" y="46"
          textAnchor="middle"
          fill="white"
          fontSize="16"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
        >
          {value}
        </text>
        {/* Unit */}
        <text
          x="50" y="60"
          textAnchor="middle"
          fill="rgba(148,163,184,0.8)"
          fontSize="9"
          fontFamily="Inter, sans-serif"
        >
          {unit}
        </text>
      </svg>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}
