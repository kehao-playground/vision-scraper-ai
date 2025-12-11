import { Language, PromptConfig } from './types';

export const GEMINI_MODELS = [
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
  { value: 'gemini-flash-lite-latest', label: 'Gemini 2.5 Flash Lite' },
  { value: 'gemini-3-pro-preview', label: 'Gemini 3 Pro (Preview)' },
];

export const LANGUAGE_PROMPTS: Record<Language, PromptConfig> = {
  [Language.ENGLISH]: {
    summaryLabel: '🤖 AI Vision Analysis (Click to expand)',
    intentLabel: 'Image Intent',
    detailsLabel: 'Key Details',
    targetLanguage: 'English'
  },
  [Language.TRADITIONAL_CHINESE]: {
    summaryLabel: '🤖 AI 視覺分析 (點擊展開)',
    intentLabel: '圖片意圖',
    detailsLabel: '關鍵資訊',
    targetLanguage: 'Traditional Chinese'
  },
  [Language.SIMPLIFIED_CHINESE]: {
    summaryLabel: '🤖 AI 视觉分析 (点击展开)',
    intentLabel: '图片意图',
    detailsLabel: '关键信息',
    targetLanguage: 'Simplified Chinese'
  },
  [Language.JAPANESE]: {
    summaryLabel: '🤖 AI ビジョン分析 (クリックして展開)',
    intentLabel: '画像の意図',
    detailsLabel: '重要な詳細',
    targetLanguage: 'Japanese'
  }
};