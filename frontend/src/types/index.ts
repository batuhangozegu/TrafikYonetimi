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
  progress?: number;      // 0–100, only while PROCESSING
}

export interface Detection {
  id: string;
  videoId: string;
  frame: number;
  timestamp: number;      // seconds from video start
  type: VehicleType;
  speed: number;          // km/h
  lane: 1 | 2 | 3 | 4;
  plate: string | null;
  confidence: number;     // 0.0–1.0
  bbox: [x: number, y: number, w: number, h: number];
}

export interface VideoStats {
  totalDetections: number;
  avgSpeed: number;
  violations: number;     // count where speed > 100
  plateRate: number;      // 0.0–1.0
  timelineData: TimelinePoint[];
  speedBuckets: SpeedBucket[];
}

export interface TimelinePoint {
  t: number;
  label: string;          // "MM:SS"
  total: number;
  lane1: number;
  lane2: number;
  lane3: number;
  lane4: number;
  avgSpeed: number;
}

export interface SpeedBucket {
  range: string;
  color: string;
  count: number;
}

export interface PlateRecord {
  id: string;
  text: string;           // e.g. "34 AB 1234"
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
