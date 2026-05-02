// src/components/ui/StatusBadge.tsx

import React from 'react';
import { statusConfig } from '../../lib/utils';
import type { VideoStatus } from '../../types';

interface Props {
  status: VideoStatus;
}

export function StatusBadge({ status }: Props) {
  const cfg = statusConfig(status);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className={`relative w-1.5 h-1.5 rounded-full ${cfg.dot} ${cfg.pulse ? 'animate-pulse' : ''}`} />
      {status}
    </span>
  );
}
