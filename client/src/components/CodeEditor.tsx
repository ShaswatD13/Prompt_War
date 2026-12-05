import Editor from '@monaco-editor/react';
import type { CodeLabLang } from '../types';

const MONACO_LANG: Record<CodeLabLang, string> = {
  python: 'python',
  java: 'java',
  cpp: 'cpp',
};

interface Props {
  language: CodeLabLang;
  value: string;
  onChange: (v: string) => void;
  height?: string;
  readOnly?: boolean;
}

export function CodeEditor({
  language,
  value,
  onChange,
  height = '420px',
  readOnly,
}: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-line shadow-inner">
      <Editor
        height={height}
        language={MONACO_LANG[language]}
        theme="vs-dark"
        value={value}
        onChange={(v) => onChange(v ?? '')}
        options={{
          readOnly: Boolean(readOnly),
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          wordWrap: 'on',
          padding: { top: 12 },
        }}
        loading={
          <div className="flex h-[420px] items-center justify-center bg-[#1e1e1e] text-sm text-zinc-400">
            Loading editor…
          </div>
        }
      />
    </div>
  );
}
