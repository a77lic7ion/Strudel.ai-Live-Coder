import React, { useState, useEffect, useRef } from 'react';
import { Message, Sender, AppTab, AppSettings, AIProvider } from './types';
import { DEFAULT_CODE } from './constants';
import PromptInput from './components/PromptInput';
import CodeEditor from './components/CodeEditor';
import SettingsModal from './components/SettingsModal';
import { generateStrudelCode, DEFAULT_OLLAMA_URL } from './services/geminiService';
import { initStrudel, playCode, stopAudio } from './services/strudelService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.PROMPT);
  const [messages, setMessages] = useState<Message[]>([]);
  const [code, setCode] = useState<string>(DEFAULT_CODE);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Initial settings with safe defaults
  const [settings, setSettings] = useState<AppSettings>({
    provider: AIProvider.GEMINI,
    apiKey: process.env.API_KEY || '', // Use env var as default if available
    apiBaseUrl: '', // Default for Ollama handled in service if empty
    model: 'gemini-2.5-flash',
    autoPlay: false 
  });
  
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Initialize Strudel environment lazily
  useEffect(() => {
    const timer = setTimeout(() => {
        initStrudel();
    }, 1000);
    
    setMessages([{
      id: 'welcome',
      text: "Hi! I'm your AI music assistant. Tell me what you want to hear, and I'll write the Strudel code for it.",
      sender: Sender.AI,
      timestamp: Date.now()
    }]);
    
    // Check if API key is missing on load to prompt user
    if (!settings.apiKey && settings.provider === AIProvider.GEMINI) {
        // Small delay to not jar the user immediately
        setTimeout(() => setIsSettingsOpen(true), 500);
    }
    
    return () => clearTimeout(timer);
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, activeTab]);

  const handleSendMessage = async (text: string) => {
    // Validation before sending
    if (settings.provider === AIProvider.GEMINI && !settings.apiKey) {
        setError("Please enter your Gemini API Key in Settings.");
        setIsSettingsOpen(true);
        return;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      text,
      sender: Sender.USER,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      // Pass current settings to generation service
      const newCode = await generateStrudelCode(messages, text, settings);
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: "Here is a pattern based on your request. Check the Generated Code tab.",
        sender: Sender.AI,
        timestamp: Date.now(),
        relatedCode: newCode
      };
      setMessages(prev => [...prev, aiMsg]);
      
      setCode(newCode);
      setActiveTab(AppTab.CODE); 
      
      if (settings.autoPlay) {
        handlePlay(newCode);
      }

    } catch (err: any) {
      setError(err.message || "Failed to generate code. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlay = async (codeToPlay: string = code) => {
    try {
      setError(null);
      await playCode(codeToPlay);
      setIsPlaying(true);
    } catch (err: any) {
      const msg = err.message || "Unknown Strudel error";
      if (msg.includes("Qn is undefined")) {
         setError("Audio Engine Error: Strudel library not fully initialized. Try reloading or checking connection.");
      } else {
         setError("Error evaluating code. Check syntax.");
      }
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    stopAudio();
    setIsPlaying(false);
  };

  return (
    <div className="flex flex-col h-screen bg-[#09090b] text-white overflow-hidden">
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#09090b]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-md flex items-center justify-center text-lg font-bold text-white shadow-lg shadow-purple-900/50">
            S
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Strudel.ai</h1>
          <span className="px-2 py-0.5 rounded-full bg-purple-900/30 text-purple-400 text-xs font-medium border border-purple-800/50">
            Beta
          </span>
        </div>
        
        <nav className="flex bg-[#18181b] p-1 rounded-lg">
          {[
            { id: AppTab.PROMPT, label: 'Prompt' },
            { id: AppTab.CODE, label: 'Generated Code' },
            { id: AppTab.REFERENCE, label: 'Reference' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AppTab)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                activeTab === tab.id 
                  ? 'bg-gray-700 text-white shadow-sm' 
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        
        <div className="w-[100px] flex justify-end">
           <button 
             onClick={() => setIsSettingsOpen(true)}
             className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors flex items-center gap-2"
             title="Settings"
           >
             {(!settings.apiKey && settings.provider === AIProvider.GEMINI) && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>}
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
               <path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.11v1.09c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.11V11a1.125 1.125 0 01.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" />
               <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
             </svg>
           </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative flex flex-col">
        {/* Error Toast */}
        {error && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-xl backdrop-blur-sm transition-all animate-in fade-in slide-in-from-top-2">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-red-500">
              <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
            </svg>
            {error}
            <button onClick={() => setError(null)} className="ml-2 hover:text-white">&times;</button>
          </div>
        )}

        <div className="flex-1 w-full h-full relative">
          
          {/* VIEW: PROMPT */}
          <div className={`absolute inset-0 flex flex-col transition-opacity duration-300 ${activeTab === AppTab.PROMPT ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
            <div className="flex-1 overflow-y-auto p-6 space-y-6" ref={chatContainerRef}>
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === Sender.USER ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl ${
                    msg.sender === Sender.USER 
                      ? 'bg-purple-700/20 text-purple-100 border border-purple-700/50 rounded-br-none' 
                      : 'bg-gray-800/50 text-gray-200 border border-gray-700 rounded-bl-none'
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    {msg.relatedCode && (
                      <div className="mt-3 pt-3 border-t border-white/10">
                         <div className="text-xs text-gray-400 mb-1 font-mono">PREVIEW:</div>
                         <pre className="text-xs font-mono bg-black/30 p-2 rounded text-green-400 overflow-x-auto max-h-32">
                           {msg.relatedCode}
                         </pre>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                 <div className="flex justify-start">
                   <div className="bg-gray-800/30 p-4 rounded-2xl rounded-bl-none border border-gray-700/50 flex items-center gap-2">
                     <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0s'}}></div>
                     <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                     <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                   </div>
                 </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-800 bg-[#09090b]/90 backdrop-blur-sm">
              <PromptInput onSendMessage={handleSendMessage} isLoading={isLoading} />
            </div>
          </div>

          {/* VIEW: CODE */}
          <div className={`absolute inset-0 p-4 flex flex-col transition-opacity duration-300 ${activeTab === AppTab.CODE ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
             <div className="flex-1 relative shadow-2xl rounded-lg overflow-hidden">
               <CodeEditor 
                  code={code} 
                  onChange={setCode} 
                  onRun={() => handlePlay(code)} 
                />
             </div>
             
             {/* Playback Bar */}
             <div className="mt-4 h-16 bg-[#18181b] border border-gray-800 rounded-xl flex items-center justify-between px-6 shadow-lg">
               <div className="flex items-center gap-4">
                 {isPlaying ? (
                   <button 
                    onClick={handleStop}
                    className="w-10 h-10 flex items-center justify-center bg-red-500/10 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition-all border border-red-500/50"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                       <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3 3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" />
                     </svg>
                   </button>
                 ) : (
                   <button 
                    onClick={() => handlePlay(code)}
                    className="w-10 h-10 flex items-center justify-center bg-green-500 text-white rounded-full hover:bg-green-400 transition-all shadow-[0_0_15px_rgba(34,197,94,0.4)] hover:shadow-[0_0_25px_rgba(34,197,94,0.6)]"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 ml-0.5">
                       <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                     </svg>
                   </button>
                 )}
                 <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-200">
                      {isPlaying ? 'Playing...' : 'Ready'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {isPlaying ? 'Audio Engine Active' : 'Press Play to Start'}
                    </span>
                 </div>
               </div>
               
               {/* Visualizer Placeholder / Beat indicator */}
               <div className="flex gap-1 h-6 items-end">
                  {isPlaying && [1,2,3,4,5,6].map(i => (
                    <div key={i} className="w-1.5 bg-purple-500 rounded-t-sm animate-pulse" style={{height: `${Math.random() * 100}%`, animationDuration: `${0.2 + Math.random() * 0.5}s`}}></div>
                  ))}
               </div>
             </div>
          </div>

          {/* VIEW: REFERENCE */}
          <div className={`absolute inset-0 p-8 overflow-y-auto transition-opacity duration-300 ${activeTab === AppTab.REFERENCE ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
            <div className="max-w-3xl mx-auto prose prose-invert prose-purple">
              <h1>Strudel Reference</h1>
              <p>Use these examples to guide your prompts or edit code manually.</p>
              
              <h3>Basic Rhythms</h3>
              <pre><code>s("bd sd") // simple kick snare</code></pre>
              
              <h3>Euclidean Rhythms</h3>
              <pre><code>s("bd(3,8)") // 3 beats distributed over 8 steps</code></pre>
              
              <h3>Melody</h3>
              <pre><code>note("c3 e3 g3 b3").sound("piano")</code></pre>
              
              <h3>Effects</h3>
              <pre><code>s("bd").lpf(500).delay(0.5)</code></pre>
              
              <div className="mt-8 p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                <h4 className="text-purple-300 m-0">Tip</h4>
                <p className="text-sm text-purple-100 mt-2">
                  Try prompting: "Add a reverb effect to the snare" or "Make the bassline faster".
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={setSettings}
      />
    </div>
  );
};

export default App;
