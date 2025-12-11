export enum Language {
  ENGLISH = 'English',
  TRADITIONAL_CHINESE = 'Traditional Chinese',
  SIMPLIFIED_CHINESE = 'Simplified Chinese',
  JAPANESE = 'Japanese',
}

export enum LogLevel {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  level: LogLevel;
  details?: string;
}

export interface AppConfig {
  geminiApiKey: string;
  jinaApiKey: string;
  url: string;
  language: Language;
  model: string;
}

export interface ProcessingStats {
  totalImages: number;
  processed: number;
  skipped: number;
  failed: number;
  currentSrc: string | null;
}

export interface PromptConfig {
  summaryLabel: string;
  intentLabel: string;
  detailsLabel: string;
  targetLanguage: string;
}