import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Renders Markdown + LaTeX math ($...$ inline and $$...$$ display) using KaTeX.
// Wrapped in overflow-x-auto so wide equations scroll horizontally instead of breaking cards.
export default function MathText({ children, className = '' }) {
  if (!children) return null;

  return (
    <div className={`math-prose max-w-full overflow-x-auto break-words ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {String(children)}
      </ReactMarkdown>
    </div>
  );
}
