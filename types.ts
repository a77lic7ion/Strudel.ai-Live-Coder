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

export interface GeminResponseConfig {
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AppSettings {
  apiBaseUrl: string;
  autoPlay: boolean;
}
