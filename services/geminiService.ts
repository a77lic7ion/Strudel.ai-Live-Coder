import { GoogleGenAI, Content } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";
import { Message, Sender } from "../types";

/**
 * Initializes the Gemini API client.
 * NOTE: In a production environment (as per the PDF report), this should be handled 
 * via a Backend-for-Frontend (BFF) pattern to keep the API Key secure.
 * For this demo implementation, we are initializing it client-side using the 
 * provided process.env.API_KEY.
 */
let ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const updateGeminiConfig = (baseUrl: string) => {
  // Re-initialize the client if a custom Base URL is provided.
  // Note: The official Node SDK might not expose baseUrl in all versions, 
  // but for web clients or proxies, this is often supported in the config object.
  // If the SDK version strictly strictly enforces only apiKey, this might be a no-op 
  // effectively, but we provide the hook for the BFF pattern proxy URL.
  const config: any = { apiKey: process.env.API_KEY };
  if (baseUrl && baseUrl.trim().length > 0) {
    config.baseUrl = baseUrl;
  }
  ai = new GoogleGenAI(config);
};

export const testConnection = async (): Promise<boolean> => {
  try {
    // Simple test to verify connectivity
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Test connection. Reply with "OK".',
    });
    return !!response.text;
  } catch (error) {
    console.error("Gemini Connection Test Failed:", error);
    throw error;
  }
};

export const generateStrudelCode = async (
  history: Message[], 
  userPrompt: string
): Promise<string> => {
  try {
    // Convert app history to Gemini Content format
    const historyContents: Content[] = history
      .filter(msg => msg.text.trim() !== "")
      .map(msg => ({
        role: msg.sender === Sender.USER ? 'user' : 'model',
        parts: [{ text: msg.sender === Sender.AI && msg.relatedCode ? `${msg.text}\n\n${msg.relatedCode}` : msg.text }]
      }));

    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 1000, 
      },
      history: historyContents
    });

    const result = await chat.sendMessage({ message: userPrompt });
    const responseText = result.text;

    if (!responseText) {
      console.warn("Gemini API returned empty text. Full result:", result);
      throw new Error("No code generated. The model may have been blocked by safety settings or returned an empty response.");
    }

    // Clean up markdown fences if the model accidentally adds them despite instructions
    let cleanCode = responseText.trim();
    if (cleanCode.startsWith("```")) {
      cleanCode = cleanCode.replace(/^```(javascript|js)?\n/, "").replace(/\n```$/, "");
    }

    return cleanCode;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
