import React, { useEffect, useRef } from 'react';
import { LogEntry, LogLevel } from '../types';
import { Info, CheckCircle, AlertTriangle, XCircle, Terminal, ChevronUp, ChevronDown } from 'lucide-react';

interface ActivityLogProps {
  logs: LogEntry[];
  isOpen: boolean;
  onToggle: () => void;
}

export const ActivityLog: React.FC<ActivityLogProps> = ({ logs, isOpen, onToggle }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs arrive, but only if open
  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isOpen]);

  const getIcon = (level: LogLevel) => {
    switch (level) {
      case LogLevel.INFO: return <Info size={14} className="text-blue-500 mt-0.5" />;
      case LogLevel.SUCCESS: return <CheckCircle size={14} className="text-green-500 mt-0.5" />;
      case LogLevel.WARNING: return <AlertTriangle size={14} className="text-yellow-500 mt-0.5" />;
      case LogLevel.ERROR: return <XCircle size={14} className="text-red-500 mt-0.5" />;
      default: return <Info size={14} className="text-gray-500" />;
    }
  };

  const getColor = (level: LogLevel) => {
    switch (level) {
      case LogLevel.INFO: return 'text-gray-600 dark:text-gray-300';
      case LogLevel.SUCCESS: return 'text-green-700 dark:text-green-400';
      case LogLevel.WARNING: return 'text-yellow-700 dark:text-yellow-400';
      case LogLevel.ERROR: return 'text-red-700 dark:text-red-400';
      default: return 'text-gray-600';
    }
  };

  return (
    <div 
      className={`
        flex flex-col 
        bg-white dark:bg-gray-900 
        border-t border-gray-200 dark:border-gray-800 
        transition-all duration-300 ease-in-out shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]
        ${isOpen ? 'h-80' : 'h-10'}
      `}
    >
      {/* Header / Toggle Bar */}
      <button 
        onClick={onToggle}
        className="h-10 px-4 flex items-center justify-between bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-750 transition-colors cursor-pointer w-full text-left focus:outline-none"
      >
        <div className="flex items-center gap-2">
          <Terminal size={16} className="text-gray-500 dark:text-gray-400" />
          <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-200">Activity Log</h3>
          {logs.length > 0 && !isOpen && (
             <span className="ml-2 text-xs text-gray-400 flex items-center">
               <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mr-2 animate-pulse"></span>
               Last: {logs[logs.length-1].message.slice(0, 50)}...
             </span>
          )}
        </div>
        <div className="text-gray-500 dark:text-gray-400">
          {isOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </div>
      </button>
      
      {/* Log Content */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs scrollbar-thin bg-gray-50 dark:bg-[#0d1117]"
      >
        {logs.length === 0 && (
          <div className="text-gray-400 italic text-center py-8">
            Ready to process. Logs will appear here.
          </div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 animate-fade-in group hover:bg-gray-100 dark:hover:bg-gray-800/50 p-1 -mx-1 rounded">
             <span className="text-gray-400 shrink-0 select-none w-16">
              {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
            </span>
            <div className="shrink-0 mt-0.5">
              {getIcon(log.level)}
            </div>
            <div className={`flex-1 break-words ${getColor(log.level)}`}>
              {log.message}
              {log.details && (
                <pre className="mt-1 p-2 bg-white dark:bg-gray-900 rounded border border-gray-200 dark:border-gray-800 overflow-x-auto text-gray-500">
                  {log.details}
                </pre>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
