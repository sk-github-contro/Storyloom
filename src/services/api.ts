import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export interface UploadResponse {
  success: boolean;
  file: any;
  message: string;
}

export interface MediaFile {
  id: string;
  name: string;
  type: 'video' | 'image';
  url: string;
  size: number;
  uploadedAt: Date;
  transcription?: string;
  tags?: string[];
  duration?: number;
  thumbnail?: string;
}

export interface Story {
  id: string;
  title: string;
  description: string;
  clips: any[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SearchParams {
  query?: string;
  tags?: string[];
  type?: 'all' | 'video' | 'image';
}

export interface StoryGenerationParams {
  prompt: string;
  mediaFiles: string[];
}

// File Upload
export const uploadFile = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      const percentCompleted = Math.round(
        (progressEvent.loaded * 100) / (progressEvent.total || 1)
      );
      console.log('Upload progress:', percentCompleted);
    },
  });

  return response.data;
};

// Media Files
export const getMediaFiles = async (): Promise<MediaFile[]> => {
  const response = await api.get('/media');
  return response.data;
};

export const getMediaFile = async (id: string): Promise<MediaFile> => {
  const response = await api.get(`/media/${id}`);
  return response.data;
};

export const updateMediaFile = async (id: string, updates: Partial<MediaFile>): Promise<MediaFile> => {
  const response = await api.put(`/media/${id}`, updates);
  return response.data;
};

// Search
export const searchMedia = async (params: SearchParams): Promise<MediaFile[]> => {
  const queryParams = new URLSearchParams();
  
  if (params.query) queryParams.append('query', params.query);
  if (params.tags && params.tags.length > 0) queryParams.append('tags', params.tags.join(','));
  if (params.type && params.type !== 'all') queryParams.append('type', params.type);

  const response = await api.get(`/search?${queryParams.toString()}`);
  return response.data;
};

// Stories
export const createStory = async (story: Omit<Story, 'id' | 'createdAt' | 'updatedAt'>): Promise<Story> => {
  const response = await api.post('/stories', story);
  return response.data.story;
};

export const getStories = async (): Promise<Story[]> => {
  const response = await api.get('/stories');
  return response.data;
};

// AI Services
export const transcribeFile = async (fileId: string): Promise<{ success: boolean; transcription: string }> => {
  const response = await api.post('/transcribe', { fileId });
  return response.data;
};

export const tagFile = async (fileId: string): Promise<{ success: boolean; tags: string[] }> => {
  const response = await api.post('/tag', { fileId });
  return response.data;
};

export const generateStory = async (params: StoryGenerationParams): Promise<any> => {
  const response = await api.post('/generate-story', params);
  return response.data;
};

// Health Check
export const healthCheck = async (): Promise<{ status: string; message: string }> => {
  const response = await api.get('/health');
  return response.data;
};

export default api; 