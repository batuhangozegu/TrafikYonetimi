// src/components/ui/Skeleton.tsx
// Shimmer loading placeholder. Use in place of content while data loads.
// 
// Usage:
//   <Skeleton className="h-12 w-full rounded-xl" />
//   <Skeleton className="h-8 w-24 rounded-lg" />

import React from 'react';

interface Props {
  className?: string;
}

export function Skeleton({ className = '' }: Props) {
  return (
    <div
      className={`${className}`}
      style={{
        background: 'linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.4s ease-in-out infinite',
        borderRadius: 8,
      }}
    />
  );
}

// Add to your global CSS:
// @keyframes shimmer {
//   0%   { background-position: -200% 0; }
//   100% { background-position:  200% 0; }
// }
