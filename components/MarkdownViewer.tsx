import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { Eye, Code, Download, Copy, Globe, ScanEye, Database, ArrowRight, Columns } from 'lucide-react';

interface MarkdownViewerProps {
  rawMarkdown: string;
  processedMarkdown: string;
  onMarkdownChange: (value: string) => void;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ 
  rawMarkdown, 
  processedMarkdown, 
  onMarkdownChange 
}) => {
  // Default to preview. 'split' is available but button hidden on mobile.
  const [activeTab, setActiveTab] = useState<'raw' | 'preview' | 'split'>('preview');
  
  // Use processed markdown if available, otherwise raw
  const displayContent = processedMarkdown || rawMarkdown;

  const handleDownload = () => {
    const blob = new Blob([displayContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'enriched_content.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(displayContent);
  };

  // Render Welcome Guide if no content
  if (!displayContent) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden shadow-sm relative">
         {/* Added overflow-y-auto to allow scrolling on mobile if content is tall */}
         <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="flex flex-col items-center justify-center min-h-full p-4 md:p-8 text-center bg-gray-50/50 dark:bg-gray-900/50">
                <div className="max-w-3xl space-y-8 md:space-y-12 animate-fade-in py-8">
                  
                  <div className="space-y-4">
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                      Prepare Web Content for RAG
                    </h2>
                    <p className="text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
                      Don't let your LLM miss out on visual data. This tool scrapes web pages and uses 
                      <strong> Gemini Vision</strong> to translate images, charts, and diagrams into searchable text descriptions.
                    </p>
                  </div>

                  {/* Workflow Diagram */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
                    {/* Arrow Connectors (Desktop) */}
                    <div className="hidden md:block absolute top-1/2 left-1/3 -translate-y-1/2 -translate-x-1/2 text-gray-300 dark:text-gray-700">
                      <ArrowRight size={24} />
                    </div>
                    <div className="hidden md:block absolute top-1/2 left-2/3 -translate-y-1/2 -translate-x-1/2 text-gray-300 dark:text-gray-700">
                      <ArrowRight size={24} />
                    </div>

                    {/* Step 1 */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col items-center gap-4 hover:border-brand-300 transition-colors z-10">
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-2">
                        <Globe size={24} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">1. Scrape</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Jina AI extracts clean markdown from any URL.</p>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col items-center gap-4 hover:border-brand-300 transition-colors z-10">
                      <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center mb-2">
                        <ScanEye size={24} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">2. Analyze</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Gemini Vision identifies charts, diagrams & intent.</p>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col items-center gap-4 hover:border-brand-300 transition-colors z-10">
                      <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mb-2">
                        <Database size={24} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">3. Enrich</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Hidden descriptions are injected for RAG context.</p>
                      </div>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-full">
                    <ArrowRight size={14} />
                    <span>Enter a URL above, upload a file, or paste Markdown to begin</span>
                  </div>

                </div>
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden shadow-sm">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700 p-1 rounded-md">
          <button 
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-all ${activeTab === 'preview' ? 'bg-white dark:bg-gray-600 shadow text-brand-600 dark:text-brand-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
          >
            <Eye size={14} /> Preview
          </button>
          <button 
            onClick={() => setActiveTab('raw')}
            className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-all ${activeTab === 'raw' ? 'bg-white dark:bg-gray-600 shadow text-brand-600 dark:text-brand-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
          >
            <Code size={14} /> Raw
          </button>
          <button 
            onClick={() => setActiveTab('split')}
            className={`hidden md:flex px-3 py-1.5 rounded text-xs font-medium items-center gap-1.5 transition-all ${activeTab === 'split' ? 'bg-white dark:bg-gray-600 shadow text-brand-600 dark:text-brand-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
          >
            <Columns size={14} /> Split
          </button>
        </div>

        <div className="flex items-center gap-2">
            <button 
                onClick={handleCopy}
                className="p-1.5 text-gray-500 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400 transition-colors rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Copy to Clipboard"
            >
                <Copy size={16} />
            </button>
            <button 
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 text-xs font-medium rounded transition-colors"
            >
                <Download size={14} /> Download .md
            </button>
        </div>
      </div>

      {/* Editor / Preview Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Raw Input */}
        <div className={`
          h-full
          ${activeTab === 'raw' ? 'w-full block' : ''}
          ${activeTab === 'preview' ? 'hidden' : ''}
          ${activeTab === 'split' ? 'hidden md:block md:w-1/2 border-r border-gray-200 dark:border-gray-700' : ''}
        `}>
          <textarea
            value={displayContent}
            onChange={(e) => onMarkdownChange(e.target.value)}
            className="w-full h-full p-4 bg-gray-50 dark:bg-gray-950 text-gray-800 dark:text-gray-200 font-mono text-sm resize-none focus:outline-none"
            placeholder="Markdown content will appear here..."
          />
        </div>

        {/* Preview */}
        <div className={`
          h-full overflow-y-auto bg-white dark:bg-gray-900 p-4 md:p-8
          ${activeTab === 'preview' ? 'w-full block' : ''}
          ${activeTab === 'raw' ? 'hidden' : ''}
          ${activeTab === 'split' ? 'w-full md:w-1/2 block' : ''}
        `}>
          <div className="prose dark:prose-invert max-w-none prose-sm prose-img:rounded-md prose-img:shadow-sm">
            <ReactMarkdown rehypePlugins={[rehypeRaw]}>
              {displayContent || "*No content to preview*"}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};