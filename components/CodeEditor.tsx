import React, { useCallback } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { dracula } from '@uiw/codemirror-theme-dracula';

interface CodeEditorProps {
  code: string;
  onChange: (val: string) => void;
  onRun: () => void;
}

const CodeEditor: React.FC<CodeEditorProps> = ({ code, onChange, onRun }) => {
  // Handle keyboard shortcuts (Ctrl+Enter to run)
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
    }
  }, [onRun]);

  return (
    <div className="h-full w-full rounded-lg overflow-hidden border border-gray-800 bg-[#282a36] shadow-xl flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 bg-[#1e1e24] border-b border-gray-800">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
          <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
          <span className="ml-2 text-xs text-gray-400 font-mono">strudel_session.js</span>
        </div>
        <div className="text-xs text-gray-500">
            Editable
        </div>
      </div>
      <div className="flex-1 overflow-auto" onKeyDown={handleKeyDown}>
        <CodeMirror
          value={code}
          height="100%"
          theme={dracula}
          extensions={[javascript({ jsx: false })]}
          onChange={onChange}
          className="text-base"
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: true,
          }}
        />
      </div>
    </div>
  );
};

export default CodeEditor;
