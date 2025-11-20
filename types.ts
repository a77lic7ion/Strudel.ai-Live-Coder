export enum Sender {
  USER = 'user',
  AI = 'ai'
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
  relatedCode?: string; // If the AI generated code with this message
}

export enum AppTab {
  PROMPT = 'prompt',
  CODE = 'code',
  REFERENCE = 'reference'
}

export interface StrudelState {
  isPlaying: boolean;
  currentCode: string;
  error: string | null;
}

export enum AIProvider {
  GEMINI = 'gemini',
  OLLAMA = 'ollama'
}

export interface AppSettings {
  provider: AIProvider;
  apiKey: string;       // Specific to Gemini
  apiBaseUrl: string;   // Specific to Ollama (or custom Gemini proxy)
  model: string;        // Selected model identifier
  autoPlay: boolean;
}
