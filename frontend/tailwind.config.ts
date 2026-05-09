// tailwind.config.ts

import type { Config } from 'tailwindcss';

export default {
  // Apply dark mode via a class on <html> element
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        primary: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
      animation: {
        'shimmer':    'shimmer 1.4s ease-in-out infinite',
        'fade-up':    'fadeUp 0.4s ease-out both',
        'slide-in':   'slideIn 0.3s ease-out',
        'slide-down': 'slideDown 0.2s ease-out',
        'count-up':   'countUp 0.6s ease-out forwards',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(20px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        slideDown: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        countUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backgroundImage: {
        // Stat card gradients — use as bg-[image:var(--tw-...)] or className
        'stat-blue':   'linear-gradient(135deg, #1e40af, #3b82f6)',
        'stat-amber':  'linear-gradient(135deg, #92400e, #f59e0b)',
        'stat-green':  'linear-gradient(135deg, #065f46, #10b981)',
        'stat-violet': 'linear-gradient(135deg, #4c1d95, #8b5cf6)',
      },
      boxShadow: {
        'primary-glow': '0 4px 20px rgba(99,102,241,0.4)',
        'blue-glow':    '0 0 40px rgba(59,130,246,0.2)',
        'card':         '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
      },
      backdropBlur: {
        xs: '4px',
      },
    },
  },
  plugins: [],
} satisfies Config;
