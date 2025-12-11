import { GoogleGenAI } from "@google/genai";
import { Language, PromptConfig } from "../types";
import { LANGUAGE_PROMPTS } from "../constants";

interface AnalysisResult {
  action: 'KEEP' | 'DELETE' | 'ENRICH';
  html?: string;
}

export const checkApiKey = async (apiKey: string, modelName: string): Promise<boolean> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    // Simple dry run to check connection.
    // We generate a tiny bit of text to verify the key.
    await ai.models.generateContent({
      model: modelName,
      contents: "Test",
    });
    return true;
  } catch (error) {
    console.error("API Key Verification Failed", error);
    return false;
  }
};

export const analyzeImageWithGemini = async (
  apiKey: string,
  modelName: string,
  base64Image: string,
  mimeType: string,
  language: Language
): Promise<AnalysisResult> => {
  
  const ai = new GoogleGenAI({ apiKey });
  const config: PromptConfig = LANGUAGE_PROMPTS[language];

  // Construct the System Instruction
  const systemPrompt = `
    Role: You are a RAG Data Enricher.
    
    Task 1: Filter (The Gatekeeper)
    - If the image is decorative (icons, logos, spacers, generic stock photos with no specific data, social media buttons), return strictly: "DELETE".
    
    Task 2: Extract & Format (The Enricher)
    - If the image is informative (charts, screenshots, text, diagrams, photos of specific products/events):
      1. Identify intent and extract text/data.
      2. Target Language: ${config.targetLanguage}
      3. Output Format: Return ONLY the following HTML block. Do not add markdown backticks.
      
      Example Structure (Output this exactly, replacing brackets):
      <details>
        <summary>${config.summaryLabel}</summary>
        <blockquote>
          <b>${config.intentLabel}:</b> [Description in ${config.targetLanguage}]<br>
          <b>${config.detailsLabel}:</b> [Extracted content/data in ${config.targetLanguage}]
        </blockquote>
      </details>
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
            {
                inlineData: {
                    mimeType: mimeType,
                    data: base64Image
                }
            },
            {
                text: "Analyze this image according to your system instructions."
            }
        ]
      },
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.2, // Low temperature for consistent formatting
      }
    });

    const text = response.text?.trim();
    
    if (!text) return { action: 'KEEP' }; // Fallback

    if (text.includes("DELETE")) {
      return { action: 'DELETE' };
    }

    // Clean up if the model wrapped it in code blocks despite instructions
    const cleanHtml = text.replace(/^```html/, '').replace(/^```/, '').replace(/```$/, '').trim();

    return { action: 'ENRICH', html: cleanHtml };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};