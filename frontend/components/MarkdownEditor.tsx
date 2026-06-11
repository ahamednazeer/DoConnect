'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  label?: string;
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write your content here... (Markdown supported)',
  minHeight = '200px',
  label
}: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
        </label>
      )}
      
      {/* Tab Switcher */}
      <div className="flex border-b border-gray-700 mb-2">
        <button
          type="button"
          onClick={() => setActiveTab('write')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'write'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Write
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'preview'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Preview
        </button>
        
        {/* Markdown Help */}
        <div className="ml-auto flex items-center text-xs text-gray-500 px-2">
          <span>💡 Markdown supported</span>
        </div>
      </div>

      {/* Editor/Preview Area */}
      <div className="border border-gray-700 rounded-lg overflow-hidden bg-gray-900">
        {activeTab === 'write' ? (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full p-4 bg-gray-900 text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            style={{ minHeight }}
          />
        ) : (
          <div 
            className="p-4 prose prose-invert prose-sm max-w-none"
            style={{ minHeight }}
          >
            {value ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight, rehypeRaw]}
                components={{
                  code: ({ node, inline, className, children, ...props }: any) => {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline ? (
                      <pre className={className}>
                        <code className={className} {...props}>
                          {children}
                        </code>
                      </pre>
                    ) : (
                      <code className="bg-gray-800 px-1 py-0.5 rounded text-sm" {...props}>
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {value}
              </ReactMarkdown>
            ) : (
              <p className="text-gray-500 italic">Nothing to preview</p>
            )}
          </div>
        )}
      </div>

      {/* Markdown Cheatsheet */}
      <details className="mt-2 text-xs text-gray-500">
        <summary className="cursor-pointer hover:text-gray-400">Markdown Guide</summary>
        <div className="mt-2 p-3 bg-gray-900 rounded border border-gray-700 space-y-1">
          <div><code>**bold**</code> → <strong>bold</strong></div>
          <div><code>*italic*</code> → <em>italic</em></div>
          <div><code>`code`</code> → <code className="bg-gray-800 px-1">code</code></div>
          <div><code># Heading</code> → Heading</div>
          <div><code>[link](url)</code> → link</div>
          <div><code>![image](url)</code> → image</div>
          <div><code>```language</code> → code block</div>
          <div><code>- list item</code> → bullet list</div>
          <div><code>1. item</code> → numbered list</div>
          <div><code>&gt; quote</code> → blockquote</div>
        </div>
      </details>
    </div>
  );
}
