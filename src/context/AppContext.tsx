import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { MediaFile, Story, UploadProgress, SearchFilters } from '../types';

interface AppState {
  mediaFiles: MediaFile[];
  stories: Story[];
  uploadProgress: UploadProgress[];
  searchFilters: SearchFilters;
  currentTab: 'upload' | 'search' | 'create';
  isLoading: boolean;
}

type AppAction =
  | { type: 'SET_MEDIA_FILES'; payload: MediaFile[] }
  | { type: 'ADD_MEDIA_FILE'; payload: MediaFile }
  | { type: 'UPDATE_MEDIA_FILE'; payload: MediaFile }
  | { type: 'SET_STORIES'; payload: Story[] }
  | { type: 'ADD_STORY'; payload: Story }
  | { type: 'UPDATE_STORY'; payload: Story }
  | { type: 'SET_UPLOAD_PROGRESS'; payload: UploadProgress[] }
  | { type: 'UPDATE_UPLOAD_PROGRESS'; payload: UploadProgress }
  | { type: 'SET_SEARCH_FILTERS'; payload: SearchFilters }
  | { type: 'SET_CURRENT_TAB'; payload: 'upload' | 'search' | 'create' }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: AppState = {
  mediaFiles: [],
  stories: [],
  uploadProgress: [],
  searchFilters: {
    query: '',
    tags: [],
    dateRange: { start: null, end: null },
    mediaType: 'all'
  },
  currentTab: 'upload',
  isLoading: false
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_MEDIA_FILES':
      return { ...state, mediaFiles: action.payload };
    case 'ADD_MEDIA_FILE':
      return { ...state, mediaFiles: [...state.mediaFiles, action.payload] };
    case 'UPDATE_MEDIA_FILE':
      return {
        ...state,
        mediaFiles: state.mediaFiles.map(file =>
          file.id === action.payload.id ? action.payload : file
        )
      };
    case 'SET_STORIES':
      return { ...state, stories: action.payload };
    case 'ADD_STORY':
      return { ...state, stories: [...state.stories, action.payload] };
    case 'UPDATE_STORY':
      return {
        ...state,
        stories: state.stories.map(story =>
          story.id === action.payload.id ? action.payload : story
        )
      };
    case 'SET_UPLOAD_PROGRESS':
      return { ...state, uploadProgress: action.payload };
    case 'UPDATE_UPLOAD_PROGRESS':
      const existingIndex = state.uploadProgress.findIndex(progress => 
        progress.fileId === action.payload.fileId
      );
      
      if (existingIndex >= 0) {
        // Update existing progress
        const newProgress = [...state.uploadProgress];
        newProgress[existingIndex] = action.payload;
        return { ...state, uploadProgress: newProgress };
      } else {
        // Add new progress
        return { ...state, uploadProgress: [...state.uploadProgress, action.payload] };
      }
    case 'SET_SEARCH_FILTERS':
      return { ...state, searchFilters: action.payload };
    case 'SET_CURRENT_TAB':
      return { ...state, currentTab: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
} 