// src/components/ui/CountUp.tsx
// Animates a number from 0 to `target` over `duration` ms on mount.

import React, { useState, useEffect } from 'react';

interface Props {
  target: number;
  duration?: number;
  /** Optional className for the wrapping span */
  className?: string;
}

export function CountUp({ target, duration = 800, className }: Props) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    let current = 0;
    const step = 16; // ~60fps
    const steps = duration / step;
    const increment = target / steps;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setDisplayed(target);
        clearInterval(timer);
      } else {
        setDisplayed(Math.floor(current));
      }
    }, step);

    return () => clearInterval(timer);
  }, [target, duration]);

  return (
    <span className={className}>
      {displayed.toLocaleString()}
    </span>
  );
}
