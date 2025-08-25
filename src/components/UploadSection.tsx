import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Video, Image, X, CheckCircle, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaFile, UploadProgress } from '../types';
import errorHandler from '../utils/errorHandler';
import ErrorNotification from './ErrorNotification';
import { AppError } from '../utils/errorHandler';

const UploadSection: React.FC = () => {
  const { state, dispatch } = useApp();
  const [, setIsUploading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setIsUploading(true);
    setError(null);
    
    // Immediately show progress for all files
    const fileIds: string[] = [];
    for (const file of acceptedFiles) {
      const fileId = Math.random().toString(36).substr(2, 9);
      fileIds.push(fileId);
      
      // Create initial progress entry
      const progress: UploadProgress = {
        fileId,
        progress: 0,
        status: 'uploading',
        message: `📁 Preparing ${file.name}...`
      };
      
      dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: progress });
    }
    
    try {
      for (let i = 0; i < acceptedFiles.length; i++) {
        const file = acceptedFiles[i];
        const fileId = fileIds[i];
        
        try {
          // Create FormData for file upload
          const formData = new FormData();
          formData.append('file', file);
          
          // Update progress to 50%
          const uploadProgress: UploadProgress = {
            fileId,
            progress: 50,
            status: 'uploading',
            message: `🚀 Uploading ${file.name} to server...`
          };
          dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: uploadProgress });
          
          // Simulate upload progress for better UX
          for (let i = 0; i <= 100; i += 10) {
            await new Promise(resolve => setTimeout(resolve, 100));
            const uploadProgress: UploadProgress = {
              fileId,
              progress: i,
              status: 'uploading',
              message: `📤 Uploading ${file.name}... ${i}%`
            };
            dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: uploadProgress });
          }
          
          // Upload to backend with AI processing
          const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          
          if (!response.ok) {
            const errorData = await response.json();
            if (response.status === 409) {
              // Duplicate file error
              throw new Error(`File already exists: ${errorData.message}`);
            } else {
              throw new Error(`Upload failed: ${response.statusText}`);
            }
          }
          
          const result = await response.json();
          
          // Update progress to 75%
          const processingProgress: UploadProgress = {
            fileId,
            progress: 75,
            status: 'processing',
            message: `🤖 AI analyzing ${file.name}...`
          };
          dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: processingProgress });
          
          // Simulate AI processing time with progress updates
          for (let i = 75; i <= 95; i += 5) {
            await new Promise(resolve => setTimeout(resolve, 200));
            const processingProgress: UploadProgress = {
              fileId,
              progress: i,
              status: 'processing',
              message: `🤖 AI analyzing ${file.name}... ${i}%`
            };
            dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: processingProgress });
          }
          
          // Create media file from server response
          const mediaFile: MediaFile = {
            id: result.file._id || fileId,
            name: result.file.name,
            type: result.file.type,
            url: result.file.url,
            size: result.file.size,
            uploadedAt: new Date(result.file.uploadedAt),
            transcription: result.file.transcription,
            tags: result.file.tags || [],
            description: result.file.description,
            detailedAnalysis: result.file.detailedAnalysis,
            duration: result.file.duration,
            thumbnail: result.file.thumbnail,
            aiProcessed: result.file.aiProcessed || false,
            processingStatus: result.file.processingStatus || 'completed'
          };
          
          dispatch({ type: 'ADD_MEDIA_FILE', payload: mediaFile });
          
          // Mark as completed
          const completedProgress: UploadProgress = {
            fileId,
            progress: 100,
            status: 'completed',
            message: `✅ ${file.name} uploaded! ${result.file.tags?.length || 0} AI tags generated.`
          };
          
          dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: completedProgress });
          
        } catch (uploadError) {
          const error = errorHandler.handleUploadError(uploadError);
          setError(error);
          
          // Mark as error
          const errorProgress: UploadProgress = {
            fileId,
            progress: 0,
            status: 'error',
            message: error.message
          };
          
          dispatch({ type: 'UPDATE_UPLOAD_PROGRESS', payload: errorProgress });
        }
      }
    } catch (error) {
      const appError = errorHandler.handleApiError(error);
      setError(appError);
    } finally {
      setIsUploading(false);
    }
  }, [dispatch]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.avi', '.mov', '.mkv'],
      'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    },
    multiple: true
  });

  const removeProgress = (fileId: string) => {
    dispatch({
      type: 'SET_UPLOAD_PROGRESS',
      payload: state.uploadProgress.filter(p => p.fileId !== fileId)
    });
  };
  


  return (
    <div className="space-y-6">
      {/* Active Uploads Banner */}
      {state.uploadProgress.length > 0 && (
        <div className="bg-gradient-to-r from-primary-500/20 to-secondary-500/20 border border-primary-400/30 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
              <div>
                <h3 className="font-semibold text-lg">Active Uploads</h3>
                <p className="text-sm text-white/60">
                  {state.uploadProgress.filter(p => p.status !== 'completed').length} file(s) uploading...
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-primary-400">
                {Math.round(
                  state.uploadProgress.reduce((sum, p) => sum + p.progress, 0) / 
                  state.uploadProgress.length
                )}%
              </div>
              <div className="text-xs text-white/60">Overall Progress</div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center">
        <h2 className="text-3xl font-bold gradient-text mb-2">Upload Media</h2>
        <p className="text-white/70">Drag & drop your videos and images to get started</p>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
          isDragActive
            ? 'border-primary-400 bg-primary-500/20'
            : 'border-white/30 hover:border-primary-400 hover:bg-white/5'
        }`}
      >
        <input {...getInputProps()} />
        <Upload size={48} className="mx-auto mb-4 text-primary-400" />
        <h3 className="text-xl font-semibold mb-2">
          {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
        </h3>
        <p className="text-white/60 mb-4">
          Support for MP4, AVI, MOV, MKV videos and JPG, PNG, GIF images
        </p>
        <div className="flex justify-center space-x-4 text-sm text-white/50">
          <div className="flex items-center space-x-1">
            <Video size={16} />
            <span>Videos</span>
          </div>
          <div className="flex items-center space-x-1">
            <Image size={16} />
            <span>Images</span>
          </div>
        </div>
      </div>

      {/* Upload Progress */}
      {state.uploadProgress.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Upload Progress</h3>
          {state.uploadProgress.map((progress) => (
            <div key={progress.fileId} className="card bg-gradient-to-r from-primary-500/20 to-secondary-500/20 border border-primary-400/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  {progress.status === 'completed' ? (
                    <CheckCircle size={24} className="text-green-400" />
                  ) : progress.status === 'error' ? (
                    <AlertCircle size={24} className="text-red-400" />
                  ) : (
                    <div className="w-6 h-6 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                  )}
                  <div>
                    <span className="font-semibold text-lg">{progress.message}</span>
                    <div className="text-sm text-white/60">{progress.progress}% complete</div>
                  </div>
                </div>
                <button
                  onClick={() => removeProgress(progress.fileId)}
                  className="text-white/50 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ease-out ${
                    progress.status === 'completed'
                      ? 'bg-green-500'
                      : progress.status === 'error'
                      ? 'bg-red-500'
                      : 'bg-gradient-to-r from-primary-500 to-secondary-500'
                  }`}
                  style={{ width: `${progress.progress}%` }}
                />
              </div>
              {progress.status === 'processing' && (
                <div className="mt-2 text-sm text-white/70">
                  🤖 AI analysis in progress...
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Recent Uploads */}
      {state.mediaFiles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Recent Uploads</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.mediaFiles.slice(-6).map((file) => (
              <div key={file.id} className="card">
                <div className="flex items-center space-x-3">
                  {file.type === 'video' ? (
                    <Video size={24} className="text-primary-400" />
                  ) : (
                    <Image size={24} className="text-secondary-400" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{file.name}</p>
                    <p className="text-sm text-white/60">
                      {file.type === 'video' && file.duration
                        ? `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}`
                        : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Notification */}
      {error && (
        <ErrorNotification
          error={error}
          onClose={() => setError(null)}
          onRetry={() => {
            setError(null);
            // You could implement retry logic here
          }}
        />
      )}
    </div>
  );
};

export default UploadSection; 