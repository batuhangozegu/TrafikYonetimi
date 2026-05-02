# Handoff: Traffic Monitoring System

## Overview

A full-featured traffic monitoring web application with three main views:

1. **Dashboard** — Upload videos, view processing stats, manage video library
2. **Video Detail** — Analyze a processed video: custom player, bounding boxes, 4 charts, detection log, plate gallery
3. **Plate Search** — Search license plates across all cameras, view sighting history, analytics, similar plates

---

## About the Design Files

The HTML files in `design/` are **high-fidelity prototypes** built with React + Tailwind (via CDN, no bundler). They are **design references**, not production code. Your task is to **recreate these designs in a proper React project** using the component library and patterns described below.

**Fidelity: High-fidelity.** All colors, spacing, typography, animations, and interactions are final and should be reproduced precisely. Pixel-perfect implementation is expected.

---

## Recommended Stack

```
React 18 + TypeScript
Vite (bundler)
Tailwind CSS 3 (with tailwind.config.ts)
React Router DOM v6 (routing)
Recharts 2 (charts)
Axios (API calls)
react-hot-toast (notifications)
lucide-react (icons — replace inline SVGs)
```

---

## Project Structure

```
src/
├── main.tsx
├── App.tsx                         # Router setup
├── lib/
│   ├── api.ts                      # Axios instance + all API calls
│   ├── mock.ts                     # Mock data generators (replace with real API)
│   └── utils.ts                    # fmtDate, fmtSize, speedColor, etc.
├── hooks/
│   ├── useToast.ts
│   └── useCountUp.ts
├── components/
│   ├── ui/
│   │   ├── StatCard.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── PlateSVG.tsx
│   │   ├── CircularGauge.tsx
│   │   ├── CountUp.tsx
│   │   ├── Skeleton.tsx
│   │   ├── Toast.tsx
│   │   └── Modal.tsx
│   ├── layout/
│   │   ├── Header.tsx
│   │   └── Breadcrumb.tsx
│   └── charts/
│       ├── VehicleTypePie.tsx
│       ├── SpeedHistogram.tsx
│       ├── LaneFlowArea.tsx
│       └── DetectionTimeline.tsx
├── pages/
│   ├── Dashboard/
│   │   ├── index.tsx
│   │   ├── UploadZone.tsx
│   │   ├── VideosTable.tsx
│   │   └── DeleteModal.tsx
│   ├── VideoDetail/
│   │   ├── index.tsx
│   │   ├── VideoPlayer.tsx
│   │   ├── StatsPanel.tsx
│   │   ├── DetectionTable.tsx
│   │   └── PlateGallery.tsx
│   └── PlateSearch/
│       ├── index.tsx
│       ├── SearchBar.tsx
│       ├── FiltersBar.tsx
│       ├── ResultCard.tsx
│       ├── PlateTimeline.tsx
│       ├── PlateAnalytics.tsx
│       └── SimilarPlates.tsx
└── types/
    └── index.ts
```

---

## Design Tokens

### Colors

```ts
// tailwind.config.ts — extend these
colors: {
  primary: {
    50:  '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',   // ← main brand blue
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  }
}
```

**Semantic colors (used as inline Tailwind classes):**

| Purpose | Light | Dark |
|---|---|---|
| Page background | `bg-slate-100` | `bg-slate-900` / `#060b14` |
| Card background | `bg-white` | `bg-slate-800/60` |
| Card border | `border-slate-200` | `border-slate-700/60` |
| Muted text | `text-slate-500` | `text-slate-400` |
| Body text | `text-slate-700` | `text-slate-200` |
| Heading text | `text-slate-800` | `text-slate-100` |

**Stat card gradients:**
```css
.stat-card-blue:   linear-gradient(135deg, #1e40af, #3b82f6)
.stat-card-amber:  linear-gradient(135deg, #92400e, #f59e0b)
.stat-card-green:  linear-gradient(135deg, #065f46, #10b981)
.stat-card-violet: linear-gradient(135deg, #4c1d95, #8b5cf6)
```

**Speed color coding:**
```ts
function speedColor(speed: number) {
  if (speed <= 50)  return 'text-emerald-500';   // green
  if (speed <= 80)  return 'text-amber-500';      // yellow
  if (speed <= 120) return 'text-orange-500';     // orange
  return 'text-red-500';                          // red — violation
}
```

**Status badge colors:**
```ts
UPLOADED:   bg-blue-100   text-blue-700   dot: bg-blue-500
PROCESSING: bg-amber-100  text-amber-700  dot: bg-amber-500  animate-pulse
COMPLETED:  bg-emerald-100 text-emerald-700 dot: bg-emerald-500
FAILED:     bg-red-100    text-red-700    dot: bg-red-500
```

### Typography

```ts
fontFamily: {
  sans: ['Inter', 'sans-serif'],
  mono: ['JetBrains Mono', 'monospace'],   // plate numbers, frame counters
}
```

**Scale used in designs:**
| Usage | Class |
|---|---|
| Page title | `text-xl font-extrabold` (gradient) |
| Section heading | `text-lg font-semibold` |
| Card label | `text-xs font-semibold uppercase tracking-wider` |
| Stat value | `text-3xl font-bold` |
| Body | `text-sm` |
| Caption | `text-xs text-slate-400` |
| Plate text | `font-mono font-bold tracking-[2px]` |

### Spacing & Radius

```
Page max-width:   max-w-7xl (1280px)
Page padding:     px-4 sm:px-6 py-8
Card padding:     p-5 or p-6
Card radius:      rounded-2xl (16px)
Badge radius:     rounded-full
Button radius:    rounded-xl (12px)
Gap between cards: gap-4 or gap-6
```

### Shadows

```css
/* Primary button */
box-shadow: 0 4px 20px rgba(99,102,241,0.4);

/* Stat card hover */
transform: scale(1.05);

/* Glass card */
backdrop-filter: blur(16px–20px);
background: rgba(30,41,59,0.7);        /* dark glass */
background: rgba(255,255,255,0.08);    /* light glass */
border: 1px solid rgba(148,163,184,0.1);
```

### Animations

```css
/* Skeleton shimmer */
@keyframes shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position:  200% 0; }
}
/* Duration: 1.4s ease-in-out infinite */

/* Fade up (section appear) */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}
/* Duration: 0.4s ease-out */

/* Slide in (toast) */
@keyframes slideIn {
  from { opacity: 0; transform: translateX(20px); }
  to   { opacity: 1; transform: translateX(0); }
}
/* Duration: 0.25s ease-out */

/* Count-up */
/* Implemented in JS: setInterval incrementing from 0 → target over 800ms */
```

---

## Screen 1: Dashboard (`/`)

### Layout
- Sticky header (64px tall, `bg-white/80 backdrop-blur-xl border-b`)
- Main: `max-w-7xl mx-auto px-4 sm:px-6 py-8`
- Stat grid: `grid grid-cols-2 lg:grid-cols-4 gap-4`
- Upload zone: full-width card below stats
- Video table: full-width card below upload

### Header
- Left: logo icon (gradient blue→violet `p-2.5 rounded-xl`), title with gradient text, live indicator dot + camera count
- Nav links: "🔍 Plate Search", "🎬 Video Detail"
- Right: refresh button (spins while loading), dark mode toggle

### StatCard component
```tsx
interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  gradient: string;      // CSS class string
  trend: 'up' | 'down';
  trendVal: string;      // e.g. "+12%"
  loading?: boolean;
  processing?: boolean;  // shows "live" spinner badge
}
```
- Icon at top-left in `bg-white/20 p-2 rounded-xl`
- Large watermark icon at top-right (opacity-10, size 80)
- Value animates from 0 on mount (CountUp hook)
- `hover:scale-105 transition-transform duration-300`
- Shows skeleton when loading

### UploadZone component
- Dashed border `border-2 border-dashed rounded-2xl`
- Drag-over: `border-blue-500 bg-blue-500/8`
- Accepted: `.mp4 .avi .mov`, max 500MB
- After file selected: shows filename, size, type, Upload button
- Upload simulates progress with `setInterval` incrementing 3–12% every 100ms
- Progress bar: animated gradient (`linear-gradient(90deg, #3b82f6, #8b5cf6, #06b6d4)`)

### VideosTable component
Key behaviors:
- Sortable columns (click header, toggle asc/desc)
- Search filters name, camera, status
- Pagination: 10 rows/page
- Row hover: `bg-blue-500/4`
- Status badge with animated dot for PROCESSING
- PROCESSING rows show a small inline progress bar
- Action buttons per row:
  - `<a href="/videos/{id}">` Eye icon → Video Detail page
  - Play icon (UPLOADED only) → calls `POST /api/videos/{id}/process`
  - Download icon (COMPLETED only)
  - Trash icon → opens DeleteModal

### DeleteModal
- `fixed inset-0` overlay with `bg-black/50 backdrop-blur-sm`
- Card: `max-w-sm w-full rounded-2xl p-6`
- Cancel + Delete (red) buttons

### API integration points
```ts
// lib/api.ts
const BASE = 'http://localhost:8080/api';

export const getVideos   = ()          => axios.get(`${BASE}/videos`);
export const uploadVideo = (file: File) => {
  const fd = new FormData();
  fd.append('file', file);
  return axios.post(`${BASE}/videos/upload`, fd, {
    onUploadProgress: (e) => { /* update progress bar */ }
  });
};
export const deleteVideo  = (id: string) => axios.delete(`${BASE}/videos/${id}`);
export const processVideo = (id: string) => axios.post(`${BASE}/videos/${id}/process`);
```

---

## Screen 2: Video Detail (`/videos/:id`)

### Layout
- Sticky header with breadcrumb: Dashboard / Videos / {filename}
- Main: `max-w-[1600px]` for wider layout
- Split: `grid xl:grid-cols-[3fr_2fr] gap-6`
  - Left 60%: VideoPlayer
  - Right 40%: StatsPanel (flex column, scrolls independently)
- Below split: ChartsSection (2×2 grid), DetectionTable, PlateGallery

### VideoPlayer component
State:
```ts
playing: boolean
frame: number       // 1–4500
progress: number    // 0–1
volume: number      // 0–1
muted: boolean
speed: 0.5 | 1 | 1.5 | 2
showOverlay: boolean    // bounding boxes
showHeatmap: boolean    // canvas heatmap
```

The video area is a 16:9 container (`aspect-ratio: 16/9`). In production, replace the placeholder SVG with a real `<video>` element. The bounding-box overlay is an absolutely-positioned `<div>` layer above the video.

Controls layout (bottom bar):
```
[←] [▶/⏸] [→]  [🔇] [volume-slider]     00:00 / 03:00   [0.5x][1x][1.5x][2x]  [⛶]
```

Scrubber: custom `<input type="range">` with blue thumb:
```css
height: 4px; border-radius: 9999px;
thumb: width:14px height:14px background:#3b82f6 box-shadow: 0 0 6px rgba(59,130,246,0.8)
```

Keyboard shortcuts: `Space` = play/pause, `←/→` = ±1 frame, `H` = toggle heatmap

### StatsPanel component
Four stat cards in a 2×2 grid:
- Total detections (blue)
- Avg speed (green)
- Speed violations >100km/h (red, pulsing dot)
- Plate detection % (violet)

Circular gauge (SVG-based):
```tsx
// Use a circle with stroke-dasharray for the filled arc
// Rotated -90deg so 0% starts at top
// Animate stroke-dasharray from 0 to target on mount
```

Mini timeline chart: `<AreaChart>` from Recharts, sampled every 10s, height=100

Vehicle type breakdown: grid of emoji+count cards per vehicle type

### Charts (Recharts)
All charts use:
```tsx
contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
```

**A) VehicleTypePie**
- `<PieChart>` with `<Pie dataKey="value" animationDuration={800}>`
- Click slice to toggle filter (faded at opacity 0.35)
- Custom label showing percentage inside slice

**B) SpeedHistogram**
- `<BarChart>` with 4 buckets: 0–50 (green), 50–80 (amber), 80–120 (orange), 120+ (red)
- `radius={[6,6,0,0]}` on bars

**C) LaneFlowArea**
- `<AreaChart>` stacked, `stackId="1"`
- 4 series (Lane 1–4), colors: `['#3b82f6','#10b981','#f59e0b','#ef4444']`
- Linear gradient fill per series

**D) DetectionTimeline**
- `<LineChart>` with `<Brush>` for zoom
- Click on point → `onJumpToTime(t)` → jumps video to that frame

### DetectionTable component
- Virtualized scroll: `max-height: 400px; overflow-y: auto`
- Per-column sort (click header)
- Filter panel (toggle open):
  - Vehicle type multi-select chips
  - Speed min/max number inputs
  - Lane selector (0=all, 1–4)
  - Plate-only toggle
- CSV export via `<a download>` data URI
- Row actions: jump to frame, copy plate (clipboard API)

### PlateGallery component
- Grid: `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6`
- Each cell: plate SVG + timestamp + confidence
- Click → enlarge modal with copy button

### API integration points
```ts
export const getVideo      = (id: string) => axios.get(`${BASE}/videos/by-video-id/${id}`);
export const getDetections = (id: string) => axios.get(`${BASE}/detections/video/${id}`);
export const getStats      = (id: string) => axios.get(`${BASE}/analytics/stats/${id}`);
```

---

## Screen 3: Plate Search (`/plates`)

### Layout
- Dark background: `radial-gradient(ellipse at top, #0a1628, #060b14)`
- Centered search bar: `max-w-3xl mx-auto`
- Filters bar below (collapsible)
- Results grid (appears after search)
- Detail panel (appears when card clicked, below grid)

### SearchBar component
State: `query, focused, listening, scanning, showDropdown`

- Input: `font-mono text-lg placeholder-slate-600`
- Glow effect on focus:
  ```css
  box-shadow: 0 0 0 2px rgba(59,130,246,0.7), 0 0 60px rgba(59,130,246,0.2)
  ```
- Autocomplete dropdown: `position:absolute top-full mt-2`, `slideDown` animation
- Voice button: uses `window.SpeechRecognition` / `webkitSpeechRecognition`
  - Active state: red pulsing ring animation
- Image scan: `<input type="file" accept="image/*">` hidden, simulates OCR

### FiltersBar component
Filters state:
```ts
{
  dateFrom: Date | null
  dateTo: Date | null
  vehicleType: string      // 'all' | VEHICLE_TYPES
  camera: string           // 'all' | CAMERA_NAMES
  speedMin: number         // 0
  speedMax: number         // 200
}
```

MiniCalendar: custom month-view calendar, `position:absolute` dropdown below trigger button

### ResultCard component
```
┌─────────────────────┐
│ [checkbox]          │  ← top-right
│ [PLATE SVG]         │
│ 🚗 Car              │
│ 🕐 Apr 28, 2:34 PM  │
│ 📍 CAM-02 5th Ave   │
│ [78.4 km/h]  3 sightings │
└─────────────────────┘
```
- `hover:translateY(-2px) hover:border-blue-500/50 hover:shadow-[0_8px_32px_rgba(59,130,246,0.15)]`
- Selected state: `border-blue-500/80 bg-blue-500/8`

### PlateDetailPanel component
Three tabs: Timeline | Analytics | Similar

**Timeline tab** (`PlateTimeline`):
- `position: relative` container with absolute `::before` line (2px, gradient blue→violet)
- Each entry offset `pl-10`, dot at `left:-40px`
- Dot color by speed: green/orange/red

**Analytics tab** (`PlateAnalytics`):
- 4 quick-stat cards (2×2)
- Speed-over-time line chart
- Hour-of-day bar chart (night hours = violet, day = blue)
- Camera distribution: horizontal progress bars

**Similar Plates tab** (`SimilarPlates`):
- Similarity score: count of matching characters / max length
- Filter: score > 0.3
- Grid with similarity score bar per plate

### PlateSVG component
```tsx
// Pure SVG — no image dependency
<svg viewBox="0 0 160 60">
  <rect ... fill="white" stroke="#94a3b8" rx="7"/>
  <rect ... fill="white" stroke="#cbd5e1" rx="5"/>
  <circle cx="13" cy="30" r="4" fill="#3b82f6"/>   // left bolt
  <circle cx="147" cy="30" r="4" fill="#3b82f6"/>  // right bolt
  <text x="80" y="39" textAnchor="middle"
    fill="#1e293b" fontSize="21" fontWeight="800"
    fontFamily="JetBrains Mono,monospace" letterSpacing="2">
    {text}
  </text>
</svg>
```

---

## TypeScript Types

```ts
// src/types/index.ts

export type VideoStatus = 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type VehicleType = 'Car' | 'Truck' | 'Bus' | 'Motorcycle' | 'Van' | 'SUV';

export interface Video {
  id: string;
  name: string;
  camera: string;
  status: VideoStatus;
  size: number;           // bytes
  duration: number;       // seconds
  detections: number;
  uploadedAt: string;     // ISO date string
  progress?: number;      // 0–100, only for PROCESSING
}

export interface Detection {
  id: string;
  videoId: string;
  frame: number;
  timestamp: number;      // seconds from start
  type: VehicleType;
  speed: number;          // km/h
  lane: 1 | 2 | 3 | 4;
  plate: string | null;   // null if not detected
  confidence: number;     // 0.0–1.0
  bbox: [x: number, y: number, w: number, h: number];
}

export interface VideoStats {
  totalDetections: number;
  avgSpeed: number;
  violations: number;     // speed > 100
  plateRate: number;      // 0.0–1.0
  timelineData: TimelinePoint[];
  speedBuckets: SpeedBucket[];
}

export interface TimelinePoint {
  t: number;              // seconds
  label: string;          // "02:34"
  total: number;
  lane1: number;
  lane2: number;
  lane3: number;
  lane4: number;
  avgSpeed: number;
}

export interface SpeedBucket {
  range: string;          // "0–50"
  color: string;
  count: number;
}

export interface PlateRecord {
  id: string;
  text: string;
  type: VehicleType;
  sightings: Sighting[];
}

export interface Sighting {
  id: string;
  ts: Date;
  speed: number;
  camera: string;
  lane: number;
  confidence: number;
}
```

---

## Routing

```tsx
// src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"            element={<Dashboard />} />
        <Route path="/videos/:id"  element={<VideoDetail />} />
        <Route path="/plates"      element={<PlateSearch />} />
      </Routes>
    </BrowserRouter>
  );
}
```

---

## State Management Notes

- **No global state needed** — each page manages its own state with `useState` / `useEffect`
- **Dark mode**: Store in `localStorage` + apply `dark` class to `<html>` element
- **Video polling**: Use `setInterval` (1s) to poll `GET /videos` while any video is PROCESSING; clear on unmount
- **Debounce search**: 300ms debounce on plate search input before hitting API
- **useMemo** for expensive derived values: filtered/sorted table rows, chart data transforms

---

## Performance Notes

- Virtualize DetectionTable if dataset > 1000 rows — use `react-window` or `@tanstack/virtual`
- Memoize chart data transforms with `useMemo`
- Lazy-load VideoDetail and PlateSearch pages with `React.lazy()` + `<Suspense>`
- Use `useCallback` on event handlers passed to child components

---

## Files in This Package

```
design/
  Traffic Monitoring Dashboard.html   — Dashboard prototype (open in browser)
  Plate Search.html                   — Plate Search prototype
  detail/
    Video Detail.html                 — Video Detail prototype

src/                                  — Scaffold source files (see below)
  types/index.ts
  lib/api.ts
  lib/utils.ts
  components/ui/PlateSVG.tsx
  components/ui/StatusBadge.tsx
  components/ui/CircularGauge.tsx

README.md                             — This file
```

Open any `.html` file in a browser to see the live interactive prototype.
