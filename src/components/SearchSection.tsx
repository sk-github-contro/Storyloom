import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, Tag, Video, Image, Play, Eye, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaFile } from '../types';
import VideoPlayer from './VideoPlayer';

const SearchSection: React.FC = () => {
  const { state, dispatch } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<'all' | 'video' | 'image'>('all');
  const [selectedVideo, setSelectedVideo] = useState<MediaFile | null>(null);

  // Get all unique tags from media files
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    state.mediaFiles.forEach(file => {
      file.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags);
  }, [state.mediaFiles]);

  // Fetch media files from backend on component mount
  useEffect(() => {
    const fetchMediaFiles = async () => {
      try {
        const response = await fetch('/api/media');
        if (response.ok) {
          const mediaFiles = await response.json();
          const processedFiles: MediaFile[] = mediaFiles.map((file: any) => ({
            id: file._id,
            name: file.name,
            type: file.type,
            url: file.url,
            size: file.size,
            uploadedAt: new Date(file.uploadedAt),
            transcription: file.transcription,
            tags: file.tags || [],
            description: file.description,
            detailedAnalysis: file.detailedAnalysis,
            duration: file.duration,
            thumbnail: file.thumbnail,
            aiProcessed: file.aiProcessed || false,
            processingStatus: file.processingStatus || 'completed'
          }));
          dispatch({ type: 'SET_MEDIA_FILES', payload: processedFiles });
        }
      } catch (error) {
        console.error('Failed to fetch media files:', error);
      }
    };

    fetchMediaFiles();
  }, [dispatch]);

  // Filter media files based on search criteria
  const filteredFiles = useMemo(() => {
    return state.mediaFiles.filter(file => {
      // Type filter
      if (selectedType !== 'all' && file.type !== selectedType) {
        return false;
      }

      // Tag filter
      if (selectedTags.length > 0 && !selectedTags.some(tag => file.tags?.includes(tag))) {
        return false;
      }

      // Text search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = file.name.toLowerCase().includes(query);
        const matchesTranscription = file.transcription?.toLowerCase().includes(query) || false;
        const matchesTags = file.tags?.some(tag => tag.toLowerCase().includes(query)) || false;
        
        return matchesName || matchesTranscription || matchesTags;
      }

      return true;
    });
  }, [state.mediaFiles, searchQuery, selectedTags, selectedType]);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTags([]);
    setSelectedType('all');
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold gradient-text mb-2">Search Media</h2>
        <p className="text-white/70">Find your videos and images using AI-powered search</p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/50" size={20} />
        <input
          type="text"
          placeholder="Search by name, transcription, or tags..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-primary-400 transition-colors"
        />
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Filter size={20} className="text-white/70" />
          <span className="font-medium">Filters</span>
        </div>

        {/* Media Type Filter */}
        <div className="flex space-x-2">
          {(['all', 'video', 'image'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                selectedType === type
                  ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white'
                  : 'bg-white/10 text-white/70 hover:text-white hover:bg-white/20'
              }`}
            >
              {type === 'all' ? 'All' : type === 'video' ? 'Videos' : 'Images'}
            </button>
          ))}
        </div>

        {/* Tags Filter */}
        {allTags.length > 0 && (
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Tag size={16} className="text-white/70" />
              <span className="text-sm font-medium">Tags</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${
                    selectedTags.includes(tag)
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/10 text-white/70 hover:text-white hover:bg-white/20'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Clear Filters */}
        {(searchQuery || selectedTags.length > 0 || selectedType !== 'all') && (
          <button
            onClick={clearFilters}
            className="text-sm text-white/60 hover:text-white transition-colors"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Results ({filteredFiles.length})
          </h3>
          {filteredFiles.length > 0 && (
            <span className="text-sm text-white/60">
              {filteredFiles.length} {filteredFiles.length === 1 ? 'item' : 'items'} found
            </span>
          )}
        </div>

        {filteredFiles.length === 0 ? (
          <div className="text-center py-12">
            <Search size={48} className="mx-auto mb-4 text-white/30" />
            <p className="text-white/60">No media files found matching your criteria</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFiles.map((file) => (
              <div key={file.id} className="card group cursor-pointer hover:scale-105 transition-transform">
                <div className="relative">
                  {file.type === 'video' ? (
                    <div className="w-full h-32 bg-gradient-to-br from-primary-500/20 to-secondary-500/20 rounded-lg mb-3 flex items-center justify-center relative overflow-hidden">
                      <Play size={32} className="text-white/70" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedVideo(file);
                        }}
                        className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-1 rounded transition-colors"
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-32 bg-gradient-to-br from-secondary-500/20 to-primary-500/20 rounded-lg mb-3 flex items-center justify-center">
                      <Image size={32} className="text-white/70" />
                    </div>
                  )}
                  <div className="flex items-center space-x-2 mb-2">
                    {file.type === 'video' ? (
                      <Video size={20} className="text-primary-400" />
                    ) : (
                      <Image size={20} className="text-secondary-400" />
                    )}
                    <span className="font-medium truncate">{file.name}</span>
                  </div>
                  
                  {file.transcription && (
                    <p className="text-sm text-white/60 line-clamp-2 mb-3">
                      {file.transcription}
                    </p>
                  )}
                  
                  {file.description && (
                    <p className="text-sm text-white/70 line-clamp-2 mb-3">
                      📷 {file.description}
                    </p>
                  )}
                  
                  {file.detailedAnalysis && (
                    <div className="mb-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs text-white/50">Scene:</span>
                        <span className="text-xs text-white/70">{file.detailedAnalysis.scene}</span>
                      </div>
                      {file.detailedAnalysis.primaryObjects.length > 0 && (
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-xs text-white/50">Main:</span>
                          <span className="text-xs text-white/70">{file.detailedAnalysis.primaryObjects.slice(0, 2).join(', ')}</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {file.tags && file.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {file.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-white/10 rounded-full text-xs text-white/70"
                        >
                          {tag}
                        </span>
                      ))}
                      {file.tags.length > 3 && (
                        <span className="px-2 py-1 bg-white/10 rounded-full text-xs text-white/70">
                          +{file.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mt-3 text-xs text-white/50">
                    <span>
                      {file.type === 'video' && file.duration
                        ? `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}`
                        : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
                    </span>
                    <span>{file.uploadedAt.toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      {selectedVideo && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-4xl">
            <button
              onClick={() => setSelectedVideo(null)}
              className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
            >
              <X size={24} />
            </button>
            <VideoPlayer
              src={`http://localhost:8080${selectedVideo.url}`}
              title={selectedVideo.name}
              className="w-full h-96"
            />
            <div className="mt-4 text-white">
              <h3 className="text-lg font-semibold mb-2">{selectedVideo.name}</h3>
              {selectedVideo.transcription && (
                <p className="text-sm text-white/70 mb-2">{selectedVideo.transcription}</p>
              )}
              {selectedVideo.description && (
                <p className="text-sm text-white/70 mb-2">📷 {selectedVideo.description}</p>
              )}
              {selectedVideo.detailedAnalysis && (
                <div className="mb-3 p-3 bg-white/10 rounded-lg">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-white/50">Scene:</span>
                      <span className="text-white/70 ml-2">{selectedVideo.detailedAnalysis.scene}</span>
                    </div>
                    <div>
                      <span className="text-white/50">Mood:</span>
                      <span className="text-white/70 ml-2">{selectedVideo.detailedAnalysis.mood}</span>
                    </div>
                    <div>
                      <span className="text-white/50">Context:</span>
                      <span className="text-white/70 ml-2">{selectedVideo.detailedAnalysis.context}</span>
                    </div>
                    {selectedVideo.detailedAnalysis.primaryObjects.length > 0 && (
                      <div className="col-span-2">
                        <span className="text-white/50">Main Objects:</span>
                        <span className="text-white/70 ml-2">{selectedVideo.detailedAnalysis.primaryObjects.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {selectedVideo.tags && selectedVideo.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedVideo.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-white/10 rounded-full text-xs text-white/70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchSection; 