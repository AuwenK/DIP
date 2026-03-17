import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MathTextProps {
  content: string;
  className?: string;
}

function normalizeMathContent(content: string): string {
  let normalized = content;

  // Support LaTeX delimiters that frequently come from copied notes.
  normalized = normalized.replace(/\\\[/g, '$$').replace(/\\\]/g, '$$');
  normalized = normalized.replace(/\\\(/g, '$').replace(/\\\)/g, '$');

  // Auto-wrap bare TeX-command tokens when no explicit delimiter exists.
  // Example: 1/(j\omega C) -> 1/(j$\omega$ C)
  if (!normalized.includes('$')) {
    normalized = normalized.replace(
      /(^|\s)([^\s$]*\\[a-zA-Z]+[^\s$]*)(?=\s|$)/g,
      (_match, prefix: string, expr: string) => `${prefix}$${expr}$`
    );
  }

  return normalized;
}

export function MathText({ content, className = '' }: MathTextProps) {
  const normalizedContent = normalizeMathContent(content);

  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          p: ({ children }) => <p className="my-0">{children}</p>,
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
