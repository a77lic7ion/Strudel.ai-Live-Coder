import { GoogleGenAI, Content, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";
import { Message, Sender, AppSettings, AIProvider } from "../types";

// Default known models for Gemini since list capabilities might be restricted by key scope
export const DEFAULT_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro"
];

export const DEFAULT_OLLAMA_URL = "http://localhost:11434";

/**
 * Fetches available models based on the provider.
 * For Gemini, returns default supported models immediately to avoid blocking UI on connection errors.
 * For Ollama, queries the /api/tags endpoint.
 */
export const fetchAvailableModels = async (settings: AppSettings): Promise<string[]> => {
  if (settings.provider === AIProvider.GEMINI) {
    // Return defaults immediately so users can select a different model if the current one is broken/404
    return DEFAULT_GEMINI_MODELS;
  } else {
    // Ollama
    const baseUrl = settings.apiBaseUrl || DEFAULT_OLLAMA_URL;
    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/tags`);
      if (!response.ok) throw new Error(`Ollama Error: ${response.statusText}`);
      const data = await response.json();
      // Ollama returns { models: [{ name: 'llama2', ... }] }
      return data.models.map((m: any) => m.name);
    } catch (err) {
      console.error("Ollama Fetch Error:", err);
      throw new Error("Could not fetch Ollama models. Check if Ollama is running and CORS is enabled.");
    }
  }
};

export const testConnection = async (settings: AppSettings): Promise<boolean> => {
  try {
    if (settings.provider === AIProvider.GEMINI) {
      if (!settings.apiKey) return false;
      const ai = new GoogleGenAI({ apiKey: settings.apiKey });
      const response = await ai.models.generateContent({
        model: settings.model || 'gemini-2.5-flash',
        contents: 'Test',
      });
      return !!response.text;
    } else {
      // Test Ollama connection
      const baseUrl = settings.apiBaseUrl || DEFAULT_OLLAMA_URL;
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/version`);
      return response.ok;
    }
  } catch (error) {
    console.error("Connection Test Failed:", error);
    return false;
  }
};

export const generateStrudelCode = async (
  history: Message[], 
  userPrompt: string,
  settings: AppSettings
): Promise<string> => {
  if (settings.provider === AIProvider.GEMINI) {
    return generateWithGemini(history, userPrompt, settings);
  } else {
    return generateWithOllama(history, userPrompt, settings);
  }
};

const generateWithGemini = async (
  history: Message[], 
  userPrompt: string,
  settings: AppSettings
): Promise<string> => {
  try {
    if (!settings.apiKey) throw new Error("Gemini API Key is missing. Please set it in Settings.");

    const ai = new GoogleGenAI({ apiKey: settings.apiKey });

    // Convert app history to Gemini Content format
    const historyContents: Content[] = history
      .filter(msg => msg.text.trim() !== "")
      .map(msg => ({
        role: msg.sender === Sender.USER ? 'user' : 'model',
        parts: [{ text: msg.sender === Sender.AI && msg.relatedCode ? `${msg.text}\n\n${msg.relatedCode}` : msg.text }]
      }));

    const chat = ai.chats.create({
      model: settings.model || 'gemini-2.5-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 8192, // Increased to prevent MAX_TOKENS errors on long responses
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }
        ]
      },
      history: historyContents
    });

    const result = await chat.sendMessage({ message: userPrompt });
    const responseText = result.text;

    if (!responseText) {
      throw new Error(`No code generated. Model status: ${result.candidates?.[0]?.finishReason || 'Unknown'}.`);
    }

    return cleanCode(responseText);
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    // Handle 404 specifically to help user
    if (error.message?.includes('404') || error.status === 404 || error.toString().includes('NOT_FOUND')) {
      throw new Error(`Model '${settings.model || 'default'}' not found or not available for your API key. Please select a different model (e.g. gemini-1.5-flash) in Settings.`);
    }
    throw error;
  }
};

const generateWithOllama = async (
  history: Message[], 
  userPrompt: string,
  settings: AppSettings
): Promise<string> => {
  try {
    const baseUrl = settings.apiBaseUrl || DEFAULT_OLLAMA_URL;
    const model = settings.model || 'llama3';

    // Construct messages for Ollama (OpenAI compatible chat format)
    const messages = [
      { role: 'system', content: SYSTEM_INSTRUCTION },
      ...history.map(msg => ({
        role: msg.sender === Sender.USER ? 'user' : 'assistant',
        content: msg.sender === Sender.AI && msg.relatedCode ? `${msg.text}\n\n${msg.relatedCode}` : msg.text
      })),
      { role: 'user', content: userPrompt }
    ];

    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        messages: messages,
        stream: false,
        options: {
          temperature: 0.7
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const responseText = data.message?.content;

    if (!responseText) throw new Error("Ollama returned empty response");

    return cleanCode(responseText);

  } catch (error) {
    console.error("Ollama API Error:", error);
    throw error;
  }
};

const cleanCode = (text: string): string => {
  let clean = text.trim();
  // Remove markdown fences
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(javascript|js)?\n/, "").replace(/\n```$/, "");
  }
  return clean;
};