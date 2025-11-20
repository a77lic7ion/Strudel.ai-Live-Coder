import React, { useState } from 'react';
import { AppSettings } from '../types';
import { updateGeminiConfig, testConnection } from '../services/geminiService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMsg, setTestMsg] = useState('');

  if (!isOpen) return null;

  const handleSave = () => {
    updateGeminiConfig(formData.apiBaseUrl);
    onSave(formData);
    onClose();
  };

  const handleTest = async () => {
    setTestStatus('testing');
    setTestMsg('');
    try {
      // Ensure we test with current form value
      updateGeminiConfig(formData.apiBaseUrl);
      const success = await testConnection();
      if (success) {
        setTestStatus('success');
        setTestMsg('Connection successful!');
      } else {
        setTestStatus('error');
        setTestMsg('Connected but received empty response.');
      }
    } catch (err) {
      setTestStatus('error');
      setTestMsg('Connection failed. Check API Key/URL.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#18181b] border border-gray-700 rounded-xl shadow-2xl w-full max-w-md p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">
              Gemini API Endpoint (Base URL)
            </label>
            <input
              type="text"
              value={formData.apiBaseUrl}
              onChange={(e) => setFormData({ ...formData, apiBaseUrl: e.target.value })}
              placeholder="https://generativelanguage.googleapis.com"
              className="w-full bg-[#09090b] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Leave empty for default. Use this for proxy/gateway configurations.
            </p>
          </div>

          <div className="flex items-center justify-between">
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

          <div className="pt-4 border-t border-gray-700">
            <div className="flex items-center justify-between mb-2">
               <span className="text-sm font-medium text-gray-300">API Status</span>
               {testStatus === 'success' && <span className="text-xs text-green-400">Online</span>}
               {testStatus === 'error' && <span className="text-xs text-red-400">Offline</span>}
            </div>
            <button
              onClick={handleTest}
              disabled={testStatus === 'testing'}
              className="w-full py-2 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-800 text-sm transition-colors"
            >
              {testStatus === 'testing' ? 'Testing...' : 'Test API Connection'}
            </button>
            {testMsg && (
              <p className={`text-xs mt-2 text-center ${testStatus === 'error' ? 'text-red-400' : 'text-green-400'}`}>
                {testMsg}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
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
