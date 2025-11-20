import React, { useState, useEffect } from 'react';
import { AppSettings, AIProvider } from '../types';
import { fetchAvailableModels, testConnection, DEFAULT_OLLAMA_URL } from '../services/geminiService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [fetchStatus, setFetchStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  // Sync with props when opened
  useEffect(() => {
    if (isOpen) {
      setFormData(settings);
      setMsg('');
      setFetchStatus('idle');
      setTestStatus('idle');
    }
  }, [isOpen, settings]);

  const handleFetchModels = async () => {
    setFetchStatus('loading');
    setMsg('Fetching models...');
    try {
      const models = await fetchAvailableModels(formData);
      setAvailableModels(models);
      setFetchStatus('success');
      setMsg(`Loaded ${models.length} models.`);
      
      // Auto-select first if current is invalid or empty
      if (models.length > 0 && (!formData.model || !models.includes(formData.model))) {
        setFormData(prev => ({ ...prev, model: models[0] }));
      }
    } catch (err: any) {
      setFetchStatus('error');
      setMsg(err.message || "Failed to fetch models.");
      setAvailableModels([]);
    }
  };

  const handleTestConnection = async () => {
    setTestStatus('testing');
    setMsg('Testing connection...');
    const success = await testConnection(formData);
    if (success) {
        setTestStatus('success');
        setMsg('Connection Successful!');
    } else {
        setTestStatus('error');
        setMsg('Connection Failed. Check API Key and Model.');
    }
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#18181b] border border-gray-700 rounded-xl shadow-2xl w-full max-w-md p-6 flex flex-col max-h-[90vh]">
        <h2 className="text-xl font-semibold text-white mb-6">AI Settings</h2>
        
        <div className="space-y-5 overflow-y-auto flex-1 pr-2">
          
          {/* Provider Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">AI Provider</label>
            <select
              value={formData.provider}
              onChange={(e) => setFormData({ ...formData, provider: e.target.value as AIProvider, model: '' })}
              className="w-full bg-[#09090b] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
            >
              <option value={AIProvider.GEMINI}>Google Gemini</option>
              <option value={AIProvider.OLLAMA}>Ollama (Local)</option>
            </select>
          </div>

          {/* Gemini Specific: API Key */}
          {formData.provider === AIProvider.GEMINI && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Gemini API Key</label>
              <input
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="Enter your API Key"
                className="w-full bg-[#09090b] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                Key is stored in memory only. <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-purple-400 hover:underline">Get a key here.</a>
              </p>
            </div>
          )}

          {/* Ollama Specific: URL */}
          {formData.provider === AIProvider.OLLAMA && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Ollama URL</label>
              <input
                type="text"
                value={formData.apiBaseUrl}
                onChange={(e) => setFormData({ ...formData, apiBaseUrl: e.target.value })}
                placeholder={DEFAULT_OLLAMA_URL}
                className="w-full bg-[#09090b] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">Default: {DEFAULT_OLLAMA_URL}</p>
            </div>
          )}

          {/* Fetch & Select Model */}
          <div className="pt-2">
            <div className="flex justify-between items-end mb-1">
               <label className="block text-sm font-medium text-gray-400">Model</label>
               <button 
                 onClick={handleFetchModels}
                 disabled={fetchStatus === 'loading'}
                 className="text-xs text-purple-400 hover:text-purple-300 underline disabled:opacity-50 disabled:no-underline"
               >
                 {fetchStatus === 'loading' ? 'Fetching...' : 'Fetch Models'}
               </button>
            </div>
            
            <select
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              className="w-full bg-[#09090b] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none disabled:opacity-50"
              onClick={() => { if(availableModels.length === 0) handleFetchModels(); }}
            >
              <option value="" disabled>Select a model...</option>
              {availableModels.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
              {!availableModels.includes(formData.model) && formData.model && (
                <option value={formData.model}>{formData.model} (Current)</option>
              )}
            </select>
          </div>

          {/* Test Connection Button */}
          <div className="pt-2 flex items-center justify-between">
             <button
               onClick={handleTestConnection}
               disabled={testStatus === 'testing' || (formData.provider === AIProvider.GEMINI && !formData.apiKey)}
               className={`text-xs px-3 py-1.5 rounded border ${
                 testStatus === 'success' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                 testStatus === 'error' ? 'border-red-500/50 text-red-400 bg-red-500/10' :
                 'border-gray-600 text-gray-300 hover:bg-gray-800'
               }`}
             >
                {testStatus === 'testing' ? 'Testing...' : 'Test Connection'}
             </button>
             
             {msg && (
               <span className={`text-xs truncate ml-2 ${
                 msg.includes('Failed') || msg.includes('Error') || testStatus === 'error' || fetchStatus === 'error' ? 'text-red-400' : 'text-green-400'
               }`}>
                 {msg}
               </span>
             )}
          </div>

          {/* Auto Play */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-800">
            <label className="text-sm font-medium text-gray-400">
              Auto-play Generated Code
            </label>
            <button 
              onClick={() => setFormData({ ...formData, autoPlay: !formData.autoPlay })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.autoPlay ? 'bg-purple-600' : 'bg-gray-700'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.autoPlay ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors text-sm font-medium shadow-lg shadow-purple-900/20"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;