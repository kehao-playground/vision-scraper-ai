import React, { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ActivityLog } from './components/ActivityLog';
import { SettingsPanel } from './components/SettingsPanel';
import { MarkdownViewer } from './components/MarkdownViewer';
import { AppConfig, Language, LogEntry, LogLevel, ProcessingStats } from './types';
import { GEMINI_MODELS } from './constants';
import { fetchMarkdownFromJina } from './services/scraperService';
import { analyzeImageWithGemini, checkApiKey } from './services/geminiService';
import { Moon, Sun } from 'lucide-react';

const DEFAULT_CONFIG: AppConfig = {
  geminiApiKey: '', // Force empty to require manual input for security
  jinaApiKey: '',
  url: '',
  language: Language.ENGLISH,
  model: GEMINI_MODELS[0].value,
};

// Helper to clean and normalize URLs extracted from Markdown
const cleanUrl = (url: string, baseUrl?: string): string => {
  if (!url) return '';
  try {
    // 1. Remove markdown escapes (e.g. \) -> ) )
    let cleaned = url.replace(/\\([()[\]])/g, '$1');
    
    // 2. Decode common HTML entities (common in scraped content)
    cleaned = cleaned
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");

    // 3. Trim whitespace
    cleaned = cleaned.trim();
    
    // 4. Remove optional title part (e.g. image.png "Title")
    // Standard markdown puts a space between url and title.
    const urlPart = cleaned.split(/\s+/)[0];

    // 5. Resolve relative URLs and normalize
    // If baseUrl is provided and valid, use it.
    if (baseUrl) {
       try {
         // Check if base is valid
         new URL(baseUrl); 
         return new URL(urlPart, baseUrl).href;
       } catch {
         // If base is invalid or urlPart is already absolute, try parsing urlPart directly
         return new URL(urlPart).href;
       }
    }
    // Fallback for absolute URLs or if no base is provided
    return new URL(urlPart).href;
  } catch (e) {
    // Fallback: return trimmed original if any parsing failed (e.g. data URLs or weird formats)
    return url.trim();
  }
};

export default function App() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [rawMarkdown, setRawMarkdown] = useState('');
  const [processedMarkdown, setProcessedMarkdown] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [isLogOpen, setIsLogOpen] = useState(false);
  
  // Track the actual applied theme for UI consistency
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [stats, setStats] = useState<ProcessingStats>({
    totalImages: 0,
    processed: 0,
    skipped: 0,
    failed: 0,
    currentSrc: null
  });

  // Theme Logic
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const computeIsDark = () => {
      if (theme === 'system') return mediaQuery.matches;
      return theme === 'dark';
    };

    const updateTheme = () => {
      const dark = computeIsDark();
      setIsDarkMode(dark);
      if (dark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    updateTheme();

    const listener = () => {
      if (theme === 'system') updateTheme();
    };
    
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [theme]);

  const addLog = useCallback((message: string, level: LogLevel = LogLevel.INFO, details?: string) => {
    setLogs(prev => [...prev, {
      id: uuidv4(),
      timestamp: new Date(),
      message,
      level,
      details
    }]);
  }, []);

  const handleManualMarkdownChange = (newMarkdown: string) => {
    // If user edits, we update both to keep them in sync until next process
    setProcessedMarkdown(newMarkdown);
    if (!isProcessing) {
        setRawMarkdown(newMarkdown); 
    }
  };

  const handleFileUpload = async (file: File) => {
    addLog(`Reading file: ${file.name}...`, LogLevel.INFO);
    try {
      const text = await file.text();
      setRawMarkdown(text);
      setProcessedMarkdown(text);
      // Clear URL since we are using an uploaded file
      setConfig(prev => ({ ...prev, url: '' }));
      addLog(`File loaded successfully: ${file.name}`, LogLevel.SUCCESS);
    } catch (error: any) {
      addLog(`Failed to read file: ${file.name}`, LogLevel.ERROR, error.message);
    }
  };

  const getBase64FromUrl = async (url: string): Promise<{ base64: string, mimeType: string }> => {
    const fetchBlob = async (targetUrl: string) => {
      const response = await fetch(targetUrl);
      if (!response.ok) throw new Error(`Status: ${response.status}`);
      return await response.blob();
    };

    let blob: Blob;
    try {
      // Try direct fetch first
      blob = await fetchBlob(url);
    } catch (e) {
      // If direct fetch fails (CORS or otherwise), try proxy
      try {
        // Using corsproxy.io as a fallback
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
        blob = await fetchBlob(proxyUrl);
      } catch (proxyError: any) {
         throw new Error(`Failed to load image. Direct: ${(e as Error).message}, Proxy: ${proxyError.message}`);
      }
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Split "data:image/png;base64,..."
        const [header, data] = base64String.split(',');
        const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
        resolve({ base64: data, mimeType });
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const processContent = async () => {
    // 1. Validation
    if (!config.geminiApiKey) {
      addLog("Gemini API Key is missing!", LogLevel.ERROR);
      setIsLogOpen(true);
      return;
    }
    
    setIsProcessing(true);
    setIsLogOpen(true); // Auto-open logs on start
    setStats({ totalImages: 0, processed: 0, skipped: 0, failed: 0, currentSrc: null });
    setLogs([]); // Clear previous logs for fresh run
    addLog("Starting analysis process...", LogLevel.INFO);

    try {
      // 2. Validate Key
      addLog("Verifying Gemini API Key...", LogLevel.INFO);
      const isValidKey = await checkApiKey(config.geminiApiKey, config.model);
      if (!isValidKey) {
        throw new Error("Invalid Gemini API Key or Model unavailable.");
      }
      addLog("API Key Verified.", LogLevel.SUCCESS);

      // 3. Fetch Markdown (if URL provided)
      let currentMarkdown = rawMarkdown;
      if (config.url) {
        addLog(`Fetching content from ${config.url} via Jina AI...`, LogLevel.INFO);
        try {
            const fetchedMd = await fetchMarkdownFromJina(config.url, config.jinaApiKey);
            currentMarkdown = fetchedMd;
            setRawMarkdown(fetchedMd);
            setProcessedMarkdown(fetchedMd); // Reset processed to raw initially
            addLog("Content scraped successfully.", LogLevel.SUCCESS);
        } catch (e: any) {
            addLog("Scraping failed.", LogLevel.ERROR, e.message);
            // If scrape fails, we might still proceed if user pasted markdown manually
            if (!currentMarkdown) {
                setIsProcessing(false);
                return;
            }
            addLog("Proceeding with manually entered Markdown.", LogLevel.WARNING);
        }
      } else if (!currentMarkdown) {
        addLog("No URL or Markdown content provided.", LogLevel.ERROR);
        setIsProcessing(false);
        return;
      }

      // 4. Parse Images
      // Regex to find ![alt](src)
      const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      const matches = [...currentMarkdown.matchAll(imageRegex)];
      
      const totalImages = matches.length;
      addLog(`Found ${totalImages} images in content.`, LogLevel.INFO);
      
      setStats(prev => ({ ...prev, totalImages }));

      let finalMarkdown = currentMarkdown;
      
      const replacements: { original: string, replacement: string }[] = [];

      for (const match of matches) {
        const [fullMatch, altText, rawSrc] = match;
        
        // Clean and Normalize URL
        const src = cleanUrl(rawSrc, config.url);
        
        setStats(prev => ({ ...prev, currentSrc: src }));

        // Filter SVGs
        if (src.toLowerCase().endsWith('.svg')) {
          addLog(`Skipping SVG: ${src}`, LogLevel.INFO);
          setStats(prev => ({ ...prev, skipped: prev.skipped + 1 }));
          continue;
        }

        try {
          addLog(`Fetching image: ${src}`, LogLevel.INFO);
          
          // Fetch and Convert to Base64
          const { base64, mimeType } = await getBase64FromUrl(src);
          
          addLog(`Analyzing image with Gemini (${config.model})...`, LogLevel.INFO);
          const result = await analyzeImageWithGemini(
            config.geminiApiKey,
            config.model,
            base64,
            mimeType,
            config.language
          );

          if (result.action === 'DELETE') {
             addLog(`Gemini marked as decorative. No enrichment.`, LogLevel.INFO);
             setStats(prev => ({ ...prev, processed: prev.processed + 1 }));
          } else if (result.action === 'ENRICH' && result.html) {
             addLog(`Enrichment generated.`, LogLevel.SUCCESS);
             // Inject HTML after the image
             const replacement = `${fullMatch}\n\n${result.html}\n`;
             replacements.push({ original: fullMatch, replacement });
             setStats(prev => ({ ...prev, processed: prev.processed + 1 }));
          } else {
             // Keep action
             setStats(prev => ({ ...prev, processed: prev.processed + 1 }));
          }

        } catch (error: any) {
          addLog(`Failed to process image: ${src}`, LogLevel.WARNING, error.message);
          setStats(prev => ({ ...prev, failed: prev.failed + 1 }));
        }
      }

      // Apply replacements
      let tempMarkdown = finalMarkdown;
      for (const { original, replacement } of replacements) {
        tempMarkdown = tempMarkdown.replace(original, replacement);
      }
      
      setProcessedMarkdown(tempMarkdown);
      addLog("Analysis complete!", LogLevel.SUCCESS);

    } catch (error: any) {
      addLog("Critical Process Error", LogLevel.ERROR, error.message);
    } finally {
      setIsProcessing(false);
      setStats(prev => ({ ...prev, currentSrc: null }));
    }
  };

  return (
    <div className="flex flex-col h-dvh font-sans transition-colors duration-200 bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-brand-500/30">
            V
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">Vision Scraper AI</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium hidden sm:block">Jina Reader + Gemini 2.5 Vision</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
           <button 
            onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            title="Toggle Theme"
          >
            {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </header>

      {/* Main Layout 
          Desktop: Fixed Layout (flex-col, overflow-hidden)
          Mobile: Flow Layout (flex-col, overflow-y-auto)
      */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Scrollable Content Area (Mobile scroll, Desktop fixed) */}
        <div className="flex-1 flex flex-col w-full overflow-y-auto md:overflow-hidden">
          
          {/* Settings Panel */}
          <div className="shrink-0 z-10">
              <SettingsPanel 
                  config={config} 
                  setConfig={setConfig} 
                  onAnalyze={processContent}
                  onFileUpload={handleFileUpload}
                  isProcessing={isProcessing}
                  stats={stats}
              />
          </div>

          {/* Workspace Area 
              Mobile: Min height to ensure usability
              Desktop: Fills remaining space
          */}
          <div className="flex-1 p-4 relative z-0 min-h-[600px] md:min-h-0 md:h-full md:overflow-hidden">
            <MarkdownViewer 
              rawMarkdown={rawMarkdown}
              processedMarkdown={processedMarkdown}
              onMarkdownChange={handleManualMarkdownChange}
            />
          </div>
        </div>

        {/* Activity Log - Bottom Drawer */}
        <div className="shrink-0 z-30 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            <ActivityLog 
                logs={logs} 
                isOpen={isLogOpen} 
                onToggle={() => setIsLogOpen(!isLogOpen)}
            />
        </div>
      </main>
    </div>
  );
}