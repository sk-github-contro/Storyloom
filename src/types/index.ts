export interface MediaFile {
  id: string;
  name: string;
  type: 'video' | 'image';
  url: string;
  size: number;
  uploadedAt: Date;
  transcription?: string;
  tags?: string[];
  description?: string;
  detailedAnalysis?: {
    primaryObjects: string[];
    secondaryObjects: string[];
    scene: string;
    mood: string;
    colors: string[];
    composition: string;
    context: string;
  };
  duration?: number;
  thumbnail?: string;
  aiProcessed?: boolean;
  processingStatus?: 'uploading' | 'processing' | 'completed' | 'error';
}

export interface Story {
  id: string;
  title: string;
  description: string;
  clips: StoryClip[];
  createdAt: Date;
  updatedAt: Date;
}

export interface StoryClip {
  id: string;
  mediaFileId: string;
  startTime: number;
  endTime: number;
  order: number;
}

export interface UploadProgress {
  fileId: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  message?: string;
}

export interface SearchFilters {
  query: string;
  tags: string[];
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  mediaType: 'all' | 'video' | 'image';
}

export interface AIResponse {
  success: boolean;
  data?: any;
  error?: string;
} 