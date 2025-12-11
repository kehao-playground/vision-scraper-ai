import React, { useRef } from 'react';
import { AppConfig, Language, ProcessingStats } from '../types';
import { GEMINI_MODELS } from '../constants';
import { Settings, Key, Globe, Layout, Search, Play, Loader2, Link, Upload } from 'lucide-react';

interface SettingsPanelProps {
  config: AppConfig;
  setConfig: React.Dispatch<React.SetStateAction<AppConfig>>;
  onAnalyze: () => void;
  onFileUpload: (file: File) => void;
  isProcessing: boolean;
  stats: ProcessingStats;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  config, 
  setConfig, 
  onAnalyze,
  onFileUpload,
  isProcessing,
  stats
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleChange = (field: keyof AppConfig, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
      // Reset so same file can be selected again
      e.target.value = '';
    }
  };

  const progressPercent = stats.totalImages > 0 
    ? Math.round((stats.processed / stats.totalImages) * 100) 
    : 0;

  return (
    <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-5 shadow-sm space-y-5">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Section 1: Main Action (Source) */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            Target Content
          </label>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Link size={18} className="text-gray-400 group-focus-within:text-brand-500 transition-colors" />
              </div>
              <input
                type="url"
                value={config.url}
                onChange={(e) => handleChange('url', e.target.value)}
                placeholder="https://example.com/article"
                className="pl-10 w-full h-11 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all"
                disabled={isProcessing}
              />
            </div>
            
            {/* File Upload Button */}
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden"
                accept=".md,.markdown,text/markdown,text/plain"
                onChange={handleFileChange}
                disabled={isProcessing}
            />
            <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="h-11 px-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-750 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                title="Upload Markdown File"
            >
                <Upload size={18} />
                <span className="hidden lg:inline font-medium text-sm">Upload</span>
            </button>

            {/* Analyze Button */}
            <button
              onClick={onAnalyze}
              disabled={isProcessing || (!config.url && !stats.totalImages && !config.geminiApiKey)} 
              className={`
                h-11 px-8 rounded-md font-medium flex items-center justify-center gap-2 text-white transition-all shadow-md
                ${isProcessing
                  ? 'bg-gray-400 cursor-not-allowed shadow-none' 
                  : 'bg-brand-600 hover:bg-brand-700 active:scale-95 hover:shadow-lg'}
              `}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Play size={18} className="fill-current" />
                  <span>Analyze & Enrich</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Section 2: Configuration */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Settings size={12} /> Configuration
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            
            {/* Gemini API Key */}
            <div className="space-y-1">
              <label className="text-xs text-gray-500 dark:text-gray-400 ml-1">Gemini API Key</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-md border border-gray-200 dark:border-gray-700 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                <Key size={14} className="text-gray-400" />
                <input 
                  type="password"
                  value={config.geminiApiKey}
                  onChange={(e) => handleChange('geminiApiKey', e.target.value)}
                  placeholder="Enter Gemini API Key"
                  className="bg-transparent border-none outline-none text-sm w-full text-gray-800 dark:text-gray-200 placeholder-gray-400"
                />
              </div>
            </div>

            {/* Jina API Key */}
            <div className="space-y-1">
              <label className="text-xs text-gray-500 dark:text-gray-400 ml-1">Jina API Key</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-md border border-gray-200 dark:border-gray-700 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                <Key size={14} className="text-gray-400" />
                <input 
                  type="password"
                  value={config.jinaApiKey}
                  onChange={(e) => handleChange('jinaApiKey', e.target.value)}
                  placeholder="Optional (Free Tier)"
                  className="bg-transparent border-none outline-none text-sm w-full text-gray-800 dark:text-gray-200 placeholder-gray-400"
                />
              </div>
            </div>

            {/* Language Selector */}
            <div className="space-y-1">
              <label className="text-xs text-gray-500 dark:text-gray-400 ml-1">Output Language</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-md border border-gray-200 dark:border-gray-700 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                <Globe size={14} className="text-gray-400" />
                <select
                  value={config.language}
                  onChange={(e) => handleChange('language', e.target.value as Language)}
                  className="bg-transparent border-none outline-none text-sm w-full text-gray-800 dark:text-gray-200 cursor-pointer"
                >
                  {Object.values(Language).map((lang) => (
                    <option key={lang} value={lang} className="text-gray-900 bg-white dark:bg-gray-900">
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Model Selector */}
            <div className="space-y-1">
              <label className="text-xs text-gray-500 dark:text-gray-400 ml-1">Vision Model</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-md border border-gray-200 dark:border-gray-700 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                <Layout size={14} className="text-gray-400" />
                 <select
                  value={config.model}
                  onChange={(e) => handleChange('model', e.target.value)}
                  className="bg-transparent border-none outline-none text-sm w-full text-gray-800 dark:text-gray-200 cursor-pointer"
                >
                  {GEMINI_MODELS.map((model) => (
                    <option key={model.value} value={model.value} className="text-gray-900 bg-white dark:bg-gray-900">
                      {model.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar (Conditional) */}
        {isProcessing && (
           <div className="space-y-2 animate-fade-in">
             <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>Progress</span>
                <span>{progressPercent}%</span>
             </div>
             <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
               <div 
                 className="bg-brand-500 h-2 rounded-full transition-all duration-300 ease-out" 
                 style={{ width: `${progressPercent}%` }}
               ></div>
             </div>
             {stats.currentSrc && (
               <div className="text-xs text-brand-600 dark:text-brand-400 truncate animate-pulse font-mono">
                 Processing: {stats.currentSrc}
               </div>
             )}
           </div>
        )}
        
      </div>
    </div>
  );
};