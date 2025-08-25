import React, { useState, useEffect } from 'react';
import { PenTool, Sparkles, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaFile } from '../types';
// import StoryMatchingAnalysis from './StoryMatchingAnalysis';

const CreateStorySection: React.FC = () => {
  const { state, dispatch } = useApp();
  const [storyPrompt, setStoryPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedStory, setGeneratedStory] = useState<string>('');
  // const [showMatchingAnalysis, setShowMatchingAnalysis] = useState(false);



  // Fetch media files on component mount
  useEffect(() => {
    const fetchMediaFiles = async () => {
      try {
        const response = await fetch('/api/media');
        if (response.ok) {
          const mediaFiles = await response.json();
          mediaFiles.forEach((file: any) => {
            const mediaFile: MediaFile = {
              id: file._id,
              name: file.name,
              type: file.type,
              url: file.url,
              size: file.size,
              uploadedAt: new Date(file.uploadedAt),
              transcription: file.transcription,
              tags: file.tags || [],
              duration: file.duration,
              thumbnail: file.thumbnail,
              aiProcessed: file.aiProcessed || false,
              processingStatus: file.processingStatus || 'completed'
            };
            dispatch({ type: 'ADD_MEDIA_FILE', payload: mediaFile });
          });
        }
      } catch (error) {
        console.error('Failed to fetch media files:', error);
      }
    };

    fetchMediaFiles();
  }, [dispatch]);
    
  const generateStory = async (selectedFileIds?: string[]) => {
    if (!storyPrompt.trim()) return;
    
    setIsGenerating(true);
    
    try {
      // Get selected media files for story generation
      const mediaFileIds = selectedFileIds || state.mediaFiles.map(file => file.id);
      
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: storyPrompt,
          mediaFileIds: mediaFileIds
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`Failed to generate story: ${response.status} ${errorText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.story) {
        // Format the story response with matching insights
        let story = `Title: ${result.story.title}

Description: ${result.story.description}

Story Structure:
${result.story.structure.map((scene: any, index: number) => 
  `${index + 1}. **${scene.scene}** (${scene.duration}): ${scene.description}`
).join('\n')}

Recommendations:
${result.story.recommendations.map((rec: string) => `- ${rec}`).join('\n')}

Total Duration: ${result.story.totalDuration}`;

        // Add matching insights if available
        if (result.matchingInsights) {
          const insights = result.matchingInsights;
          story += `\n\n🎯 **Intelligent Matching Analysis:**
- Prompt Themes: ${insights.promptAnalysis?.themes?.join(', ') || 'None detected'}
- Total Media Files: ${insights.matches?.length || 0}
- High Relevance Clips: ${insights.matches?.filter((m: any) => m.relevanceScore > 0.7).length || 0}
- Average Relevance Score: ${insights.totalRelevance ? Math.round(insights.totalRelevance * 100) : 0}%

📊 **Narrative Role Distribution:**
${Object.entries(insights.storyStructure || {}).map(([role, clips]: [string, any]) => 
  clips.length > 0 ? `- ${role.charAt(0).toUpperCase() + role.slice(1)}: ${clips.length} clips` : ''
).filter(Boolean).join('\n')}`;
        }
        
        setGeneratedStory(story);
      } else {
        throw new Error(result.error || 'Story generation failed');
      }
    } catch (error: any) {
      console.error('Story generation error:', error);
      setGeneratedStory(`Error generating story: ${error.message || 'Unknown error'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center">
          <PenTool className="w-6 h-6 mr-3 text-blue-600" />
          Create Story
        </h2>
        {/* Temporarily disabled to test textarea
        <button
          onClick={() => setShowMatchingAnalysis(!showMatchingAnalysis)}
          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 flex items-center"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {showMatchingAnalysis ? 'Hide' : 'Show'} AI Analysis
        </button>
        */}
      </div>

      {/* Story Prompt Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Story Prompt
        </label>
        <textarea
          value={storyPrompt}
          onChange={(e) => {
            console.log('Textarea onChange triggered:', e.target.value);
            setStoryPrompt(e.target.value);
          }}
          onFocus={() => console.log('Textarea focused')}
          onBlur={() => console.log('Textarea blurred')}
          onKeyDown={(e) => console.log('Key pressed:', e.key)}
          placeholder="Describe the story you want to create..."
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={3}
          style={{ 
            zIndex: 9999, 
            position: 'relative',
            backgroundColor: 'white',
            color: 'black'
          }}
        />
        <div className="mt-2 text-xs text-gray-500">
          Debug: Value length: {storyPrompt.length}, Value: "{storyPrompt}"
        </div>
      </div>

      {/* AI Matching Analysis */}
      {/* Temporarily disabled to test textarea
      {showMatchingAnalysis && (
        <div className="mb-6">
          <StoryMatchingAnalysis
            prompt={storyPrompt}
            mediaFiles={state.mediaFiles}
            onGenerateStory={generateStory}
          />
        </div>
      )}
      */}

      {/* Available Media Files */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Available Media Files</h3>
        {state.mediaFiles.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Play className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No media files available. Upload some files first.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.mediaFiles.map((file) => (
              <div key={file.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900 truncate">{file.name}</h4>
                  <span className="text-xs text-gray-500 capitalize">{file.type}</span>
                </div>
                {file.tags && file.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {file.tags.slice(0, 3).map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-100 text-xs text-blue-800 rounded">
                        {tag}
                      </span>
                    ))}
                    {file.tags.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-xs text-gray-600 rounded">
                        +{file.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}
                {file.description && (
                  <div className="text-xs text-gray-600 mb-2">
                    📷 {file.description}
                  </div>
                )}
                {file.detailedAnalysis && (
                  <div className="text-xs text-gray-500 mb-2">
                    <div className="flex items-center space-x-2">
                      <span>Scene:</span>
                      <span className="text-gray-700">{file.detailedAnalysis.scene}</span>
                    </div>
                    {file.detailedAnalysis.primaryObjects.length > 0 && (
                      <div className="flex items-center space-x-2">
                        <span>Main:</span>
                        <span className="text-gray-700">{file.detailedAnalysis.primaryObjects.slice(0, 2).join(', ')}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="text-xs text-gray-500">
                  {file.duration && `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generate Story Button */}
      <div className="flex justify-center">
        <button
          onClick={() => generateStory()}
          disabled={isGenerating || !storyPrompt.trim() || state.mediaFiles.length === 0}
          className="px-8 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Generating Story...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              Generate Story
            </>
          )}
        </button>
      </div>

      {/* Generated Story Display */}
      {generatedStory && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Generated Story</h3>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
              {generatedStory}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateStorySection; 