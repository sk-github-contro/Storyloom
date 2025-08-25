import React from 'react';
import { Upload, Search, PenTool } from 'lucide-react';
import { useApp } from '../context/AppContext';

const Navigation: React.FC = () => {
  const { state, dispatch } = useApp();

  const tabs = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'create', label: 'Create Story', icon: PenTool },
  ] as const;

  return (
    <nav className="glass-effect rounded-xl p-2 mb-8">
      <div className="flex space-x-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = state.currentTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => dispatch({ type: 'SET_CURRENT_TAB', payload: tab.id })}
              className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={20} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Navigation; 