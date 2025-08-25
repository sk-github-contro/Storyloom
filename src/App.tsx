import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navigation from './components/Navigation';
import UploadSection from './components/UploadSection';
import SearchSection from './components/SearchSection';
import CreateStorySection from './components/CreateStorySection';
import { Sparkles, Brain, Zap } from 'lucide-react';

const AppContent: React.FC = () => {
  const { state } = useApp();

  const renderCurrentSection = () => {
    switch (state.currentTab) {
      case 'upload':
        return <UploadSection />;
      case 'search':
        return <SearchSection />;
      case 'create':
        return <CreateStorySection />;
      default:
        return <UploadSection />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-secondary-900 to-primary-800">
      {/* Header */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-600/20 to-secondary-600/20"></div>
        <div className="relative z-10 container mx-auto px-6 py-8">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <Sparkles size={32} className="text-primary-400" />
              <h1 className="text-4xl font-bold gradient-text">MemoryAI</h1>
              <Brain size={32} className="text-secondary-400" />
            </div>
            <p className="text-xl text-white/80 max-w-2xl mx-auto">
              AI-powered video storytelling platform that transforms your memories into compelling stories
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="card text-center">
              <Zap size={32} className="mx-auto mb-3 text-primary-400" />
              <h3 className="text-lg font-semibold mb-2">Smart Upload</h3>
              <p className="text-sm text-white/70">
                Drag & drop your videos and images with AI-powered processing
              </p>
            </div>
            <div className="card text-center">
              <Brain size={32} className="mx-auto mb-3 text-secondary-400" />
              <h3 className="text-lg font-semibold mb-2">AI Transcription</h3>
              <p className="text-sm text-white/70">
                Automatic speech recognition and intelligent tagging
              </p>
            </div>
            <div className="card text-center">
              <Sparkles size={32} className="mx-auto mb-3 text-primary-400" />
              <h3 className="text-lg font-semibold mb-2">Story Generation</h3>
              <p className="text-sm text-white/70">
                Create compelling narratives from your media collection
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 pb-12">
        <Navigation />
        <div className="animate-fade-in">
          {renderCurrentSection()}
        </div>
        

      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-12">
        <div className="container mx-auto px-6 py-8">
          <div className="text-center text-white/60">
            <p>&copy; 2024 MemoryAI. Built with React, TypeScript, and Tailwind CSS.</p>
            <p className="text-sm mt-2">
              AI-powered video storytelling platform for creating meaningful memories
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App; 