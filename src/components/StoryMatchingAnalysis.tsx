import React, { useState } from 'react';
import { Search, Target, BarChart3, Lightbulb, Star, Clock, Users, MapPin } from 'lucide-react';

interface StoryMatchingAnalysisProps {
  prompt: string;
  mediaFiles: any[];
  onGenerateStory: (selectedFileIds: string[]) => void;
}

const StoryMatchingAnalysis: React.FC<StoryMatchingAnalysisProps> = ({
  prompt,
  mediaFiles,
  onGenerateStory
}) => {
  const [analysis, setAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);

  const analyzeMatch = async () => {
    if (!prompt.trim() || mediaFiles.length === 0) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-story-match', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: prompt,
          mediaFileIds: mediaFiles.map(file => file.id)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to analyze story match');
      }

      const result = await response.json();
      setAnalysis(result);
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600 bg-green-100';
    if (score >= 0.6) return 'text-blue-600 bg-blue-100';
    if (score >= 0.4) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getNarrativeRoleIcon = (role: string) => {
    switch (role) {
      case 'introduction': return <Clock className="w-4 h-4" />;
      case 'establishing': return <MapPin className="w-4 h-4" />;
      case 'development': return <BarChart3 className="w-4 h-4" />;
      case 'climax': return <Star className="w-4 h-4" />;
      case 'resolution': return <Target className="w-4 h-4" />;
      case 'transition': return <Users className="w-4 h-4" />;
      default: return <Search className="w-4 h-4" />;
    }
  };

  const toggleFileSelection = (fileId: string) => {
    setSelectedFiles(prev => 
      prev.includes(fileId) 
        ? prev.filter(id => id !== fileId)
        : [...prev, fileId]
    );
  };

  if (!analysis) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Target className="w-5 h-5 mr-2" />
            Story Matching Analysis
          </h3>
          <button
            onClick={analyzeMatch}
            disabled={isAnalyzing || !prompt.trim() || mediaFiles.length === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isAnalyzing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Analyzing...
              </>
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Analyze Match
              </>
            )}
          </button>
        </div>
        
        <div className="text-gray-600 text-sm">
          <p>Click "Analyze Match" to see how well your prompt matches your media files.</p>
          <p className="mt-2">This will show relevance scores, narrative roles, and story suggestions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Target className="w-5 h-5 mr-2" />
          Story Matching Analysis
        </h3>
        <button
          onClick={analyzeMatch}
          disabled={isAnalyzing}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {isAnalyzing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Analyzing...
            </>
          ) : (
            <>
              <Search className="w-4 h-4 mr-2" />
              Re-analyze
            </>
          )}
        </button>
      </div>

      {/* Prompt Analysis */}
      <div className="mb-6">
        <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
          <Lightbulb className="w-4 h-4 mr-2" />
          Prompt Analysis
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-3 rounded-md">
            <div className="text-sm text-blue-600 font-medium">Themes Detected</div>
            <div className="text-lg font-semibold text-blue-800">
              {analysis.promptAnalysis.themes.length > 0 
                ? analysis.promptAnalysis.themes.join(', ')
                : 'None detected'
              }
            </div>
          </div>
          <div className="bg-green-50 p-3 rounded-md">
            <div className="text-sm text-green-600 font-medium">Story Type</div>
            <div className="text-lg font-semibold text-green-800 capitalize">
              {analysis.promptAnalysis.storyType || 'General'}
            </div>
          </div>
          <div className="bg-purple-50 p-3 rounded-md">
            <div className="text-sm text-purple-600 font-medium">Confidence</div>
            <div className="text-lg font-semibold text-purple-800">
              {Math.round(analysis.promptAnalysis.confidence * 100)}%
            </div>
          </div>
        </div>
      </div>

      {/* Matching Results */}
      <div className="mb-6">
        <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
          <BarChart3 className="w-4 h-4 mr-2" />
          Media File Matching
        </h4>
        <div className="space-y-3">
          {analysis.matches.map((match: any, index: number) => (
            <div
              key={match.mediaFile.id}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedFiles.includes(match.mediaFile.id)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => toggleFileSelection(match.mediaFile.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-gray-900">
                      {match.mediaFile.name}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRelevanceColor(match.relevanceScore)}`}>
                      {Math.round(match.relevanceScore * 100)}% match
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      {getNarrativeRoleIcon(match.narrativeRole)}
                      <span className="capitalize">{match.narrativeRole}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>Order: {match.suggestedOrder}</span>
                    </div>
                  </div>
                  {match.mediaFile.tags && match.mediaFile.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {match.mediaFile.tags.slice(0, 3).map((tag: string) => (
                        <span key={tag} className="px-2 py-1 bg-gray-100 text-xs text-gray-600 rounded">
                          {tag}
                        </span>
                      ))}
                      {match.mediaFile.tags.length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-xs text-gray-600 rounded">
                          +{match.mediaFile.tags.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedFiles.includes(match.mediaFile.id)}
                    onChange={() => toggleFileSelection(match.mediaFile.id)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      {analysis.insights && analysis.insights.length > 0 && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
            <Lightbulb className="w-4 h-4 mr-2" />
            Story Insights
          </h4>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <ul className="space-y-2">
              {analysis.insights.map((insight: string, index: number) => (
                <li key={index} className="flex items-start gap-2 text-sm text-yellow-800">
                  <span className="text-yellow-600 mt-0.5">•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <div className="text-sm text-gray-600">
          <span className="font-medium">{selectedFiles.length}</span> files selected
          {selectedFiles.length > 0 && (
            <span className="ml-2">
              (High relevance: {analysis.matches.filter((m: any) => 
                selectedFiles.includes(m.mediaFile.id) && m.relevanceScore > 0.7
              ).length})
            </span>
          )}
        </div>
        <button
          onClick={() => onGenerateStory(selectedFiles.length > 0 ? selectedFiles : mediaFiles.map(f => f.id))}
          disabled={selectedFiles.length === 0 && mediaFiles.length === 0}
          className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Generate Story
        </button>
      </div>
    </div>
  );
};

export default StoryMatchingAnalysis; 