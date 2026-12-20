import React from 'react';
import katex from 'katex';

interface RichMathTextProps {
  text: string;
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return expr;
  }
}

/**
 * Renders inline markdown (**bold**, `code`) and inline math ($...$, \(...\)).
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*|`[^`\n]+?`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('\\(') && token.endsWith('\\)')) {
      const expr = token.slice(2, -2);
      nodes.push(
        <span
          key={key++}
          className="inline-block align-middle mx-0.5"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, false) }}
        />
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const expr = token.slice(1, -1);
      nodes.push(
        <span
          key={key++}
          className="inline-block align-middle mx-0.5"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, false) }}
        />
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-amber-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="rounded bg-slate-900/90 border border-slate-700/80 px-1.5 py-0.5 font-mono text-[11px] text-emerald-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderProseBlock(block: string, keyPrefix: number): React.ReactNode {
  const lines = block.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={`${keyPrefix}-sp-${idx}`} className="h-1.5" />;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
    if (headingMatch) {
      return (
        <div
          key={`${keyPrefix}-h-${idx}`}
          className="font-bold text-amber-200 mt-2 mb-1 text-xs sm:text-sm"
        >
          {renderInlineTokens(headingMatch[1])}
        </div>
      );
    }

    const bulletMatch = trimmed.match(/^[-•*]\s+(.*)$/);
    if (bulletMatch) {
      return (
        <div key={`${keyPrefix}-b-${idx}`} className="flex items-start gap-2 pl-1 my-0.5">
          <span className="text-amber-400 mt-0.5">•</span>
          <span className="flex-1">{renderInlineTokens(bulletMatch[1])}</span>
        </div>
      );
    }

    return (
      <div key={`${keyPrefix}-p-${idx}`} className="my-0.5 leading-relaxed">
        {renderInlineTokens(line)}
      </div>
    );
  });
}

/**
 * Shared rich text + KaTeX math + fenced code block renderer for Vaani messages
 * and per-question streaming physics/math solutions.
 */
export const RichMathText: React.FC<RichMathTextProps> = React.memo(({ text }) => {
  // Split fenced code blocks and display math blocks ($$...$$ or \[...\])
  const blockRegex = /(```[\s\S]*?```|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g;
  const parts = text.split(blockRegex);

  return (
    <div className="space-y-1">
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3);
          const newlineIdx = inner.indexOf('\n');
          const code = newlineIdx >= 0 ? inner.slice(newlineIdx + 1) : inner;
          const lang = newlineIdx >= 0 ? inner.slice(0, newlineIdx).trim() : '';
          return (
            <pre
              key={idx}
              className="my-2 overflow-x-auto rounded-xl bg-[#04060A] border border-slate-800 p-3 text-[12px] font-mono text-emerald-200 leading-relaxed"
            >
              {lang && (
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                  {lang}
                </span>
              )}
              <code>{code}</code>
            </pre>
          );
        }

        if (
          (part.startsWith('$$') && part.endsWith('$$')) ||
          (part.startsWith('\\[') && part.endsWith('\\]'))
        ) {
          const expr = part.slice(2, -2);
          return (
            <div
              key={idx}
              className="my-2 overflow-x-auto py-1.5 px-2 rounded-xl bg-slate-950/60 border border-amber-500/15 text-center text-amber-50"
              dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
            />
          );
        }

        return <React.Fragment key={idx}>{renderProseBlock(part, idx)}</React.Fragment>;
      })}
    </div>
  );
});

RichMathText.displayName = 'RichMathText';
