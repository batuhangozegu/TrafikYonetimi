export interface Video {
  id: number;
  videoId: string;
  originalFilename: string;
  status: 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  uploadDate: string;
  filePath?: string;
  durationSeconds?: number;
  fps?: number;
  width?: number;
  height?: number;
  totalFrames?: number;
  size?: number;
}

export interface Detection {
  id: number;
  videoId: string;
  frameNumber: number;
  timestamp: number;
  vehicleType: string;
  speedKmh: number;
  laneNumber: number;
  plateNumber: string | null;
  confidence: number;
  bbox: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
}

export interface Stats {
  totalVehicles: number;
  averageSpeed: number;
  maxSpeed: number;
  minSpeed: number;
  platesDetected: number;
  vehicleTypeDistribution: Record<string, number>;
  laneDistribution: Record<string, number>;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(1));
}

function randIn<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const STATUSES: Video['status'][] = ['UPLOADED', 'PROCESSING', 'COMPLETED', 'FAILED'];
const VEHICLE_TYPES = ['Car', 'Truck', 'Bus', 'Motorcycle', 'Van'];
const PLATE_PREFIXES = ['34', '06', '35', '16', '41'];
const PLATE_LETTERS = 'ABCDEFGHJKLMNPRSTUVYZ'.split('');

function genPlate(): string {
  return `${randIn(PLATE_PREFIXES)} ${randIn(PLATE_LETTERS)}${randIn(PLATE_LETTERS)} ${randInt(1000, 9999)}`;
}

export function generateMockVideos(count: number = 18): Video[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    videoId: `vid-${String(i + 1).padStart(4, '0')}`,
    originalFilename: `traffic_${String(i + 1).padStart(3, '0')}.mp4`,
    status: i === 3 ? 'PROCESSING' : randIn(STATUSES),
    uploadDate: new Date(Date.now() - randInt(0, 30) * 86400000).toISOString(),
    durationSeconds: randInt(30, 300),
    fps: 30,
    width: 1920,
    height: 1080,
    totalFrames: randInt(900, 9000),
    size: randInt(12, 480) * 1024 * 1024,
  }));
}

export function generateMockDetections(videoId: string, count: number = 320): Detection[] {
  return Array.from({ length: count }, (_, i) => {
    const frame = randInt(1, 4500);
    const hasPlate = Math.random() > 0.3;
    
    return {
      id: i + 1,
      videoId,
      frameNumber: frame,
      timestamp: frame / 30,
      vehicleType: randIn(VEHICLE_TYPES),
      speedKmh: randFloat(15, 145),
      laneNumber: randInt(1, 4),
      plateNumber: hasPlate ? genPlate() : null,
      confidence: randFloat(0.72, 0.99),
      bbox: {
        x1: randInt(50, 800),
        y1: randInt(50, 400),
        x2: randInt(80, 200),
        y2: randInt(50, 120),
      },
    };
  }).sort((a, b) => a.frameNumber - b.frameNumber);
}

export function generateMockStats(detections: Detection[]): Stats {
  const vehicleTypeDist: Record<string, number> = {};
  const laneDist: Record<string, number> = {};
  let totalSpeed = 0;
  let maxSpeed = 0;
  let minSpeed = 999;
  let platesDetected = 0;

  detections.forEach(d => {
    vehicleTypeDist[d.vehicleType] = (vehicleTypeDist[d.vehicleType] || 0) + 1;
    laneDist[`Lane ${d.laneNumber}`] = (laneDist[`Lane ${d.laneNumber}`] || 0) + 1;
    totalSpeed += d.speedKmh;
    maxSpeed = Math.max(maxSpeed, d.speedKmh);
    minSpeed = Math.min(minSpeed, d.speedKmh);
    if (d.plateNumber) platesDetected++;
  });

  return {
    totalVehicles: detections.length,
    averageSpeed: totalSpeed / detections.length,
    maxSpeed,
    minSpeed,
    platesDetected,
    vehicleTypeDistribution: vehicleTypeDist,
    laneDistribution: laneDist,
  };
}

// Mock API simulation
export const mockAPI = {
  async getVideos(): Promise<Video[]> {
    await new Promise(resolve => setTimeout(resolve, 800));
    return generateMockVideos(18);
  },

  async getVideoById(videoId: string): Promise<Video | null> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const videos = generateMockVideos(18);
    return videos.find(v => v.videoId === videoId) || null;
  },

  async getDetections(videoId: string): Promise<Detection[]> {
    await new Promise(resolve => setTimeout(resolve, 600));
    return generateMockDetections(videoId, 320);
  },

  async getStats(videoId: string): Promise<Stats> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const detections = generateMockDetections(videoId, 320);
    return generateMockStats(detections);
  },

  async uploadVideo(file: File): Promise<Video> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
      id: Date.now(),
      videoId: `vid-${Date.now()}`,
      originalFilename: file.name,
      status: 'UPLOADED',
      uploadDate: new Date().toISOString(),
      durationSeconds: 120,
      fps: 30,
      width: 1920,
      height: 1080,
      totalFrames: 3600,
      size: file.size,
    };
  },

  async deleteVideo(id: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
  },

  async searchByPlate(plate: string): Promise<Detection[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const allDetections = generateMockDetections('vid-0001', 100);
    return allDetections.filter(d => 
      d.plateNumber?.toLowerCase().includes(plate.toLowerCase())
    );
  },
};