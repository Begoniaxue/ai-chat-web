import React, { useMemo, useState } from 'react';
import { marked } from 'marked';
import hljs from 'highlight.js';
import katex from 'katex';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import 'highlight.js/styles/github-dark.css';
import 'katex/dist/katex.min.css';

marked.setOptions({
  breaks: true,
  gfm: true,
});

interface CodeBlockProps {
  code: string;
  language: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const highlightedCode = useMemo(() => {
    try {
      if (language && hljs.getLanguage(language)) {
        return hljs.highlight(code, { language }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return code;
    }
  }, [code, language]);

  const lineCount = code.split('\n').length;

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-language">{language || 'text'}</span>
        <div className="code-actions">
          {lineCount > 20 && (
            <button
              className="code-action-btn"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? '展开' : '折叠'}
            >
              {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              {collapsed ? '展开' : '折叠'}
            </button>
          )}
          <button
            className="code-action-btn"
            onClick={handleCopy}
            title="复制代码"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? '已复制' : '复制'}
          </button>
        </div>
      </div>
      <pre className={`code-block-content ${collapsed ? 'collapsed' : ''}`}>
        <code
          className={`hljs language-${language}`}
          dangerouslySetInnerHTML={{ __html: highlightedCode }}
        />
      </pre>
      {collapsed && (
        <div className="code-block-expand" onClick={() => setCollapsed(false)}>
          点击展开全部内容（共 {lineCount} 行）
        </div>
      )}
    </div>
  );
};

const renderInlineMath = (text: string): string => {
  return text.replace(/\$([^$\n]+)\$/g, (match, formula) => {
    try {
      return katex.renderToString(formula, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      return match;
    }
  });
};

const renderBlockMath = (text: string): string => {
  const blockMathRegex = /\$\$([\s\S]*?)\$\$/g;
  return text.replace(blockMathRegex, (match, formula) => {
    try {
      return `<div class="block-math">${katex.renderToString(formula, {
        throwOnError: false,
        displayMode: true,
      })}</div>`;
    } catch {
      return match;
    }
  });
};

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const html = useMemo(() => {
    try {
      const processedContent = renderBlockMath(content);
      const tokens = marked.lexer(processedContent);
      
      tokens.forEach((token: any) => {
        if (token.type === 'code') {
          token.raw = `<div class="code-block-placeholder"></div>`;
        } else if (token.type === 'text') {
          token.text = renderInlineMath(token.text);
        } else if (token.tokens) {
          const walkTokens = (tokens: any[]) => {
            tokens.forEach((t: any) => {
              if (t.type === 'text') {
                t.text = renderInlineMath(t.text);
              }
              if (t.tokens) {
                walkTokens(t.tokens);
              }
            });
          };
          walkTokens(token.tokens);
        }
      });

      let html = marked.parser(tokens);
      
      const codeBlocks: { code: string; language: string }[] = [];
      content.replace(/```(\w+)?\n([\s\S]*?)```/g, (_match, lang, code) => {
        codeBlocks.push({ code: code.trim(), language: lang || '' });
        return '';
      });

      let codeIndex = 0;
      html = html.replace(
        /<div class="code-block-placeholder"><\/div>/g,
        () => {
          codeIndex++;
          return `<div class="code-block-marker" data-index="${codeIndex - 1}"></div>`;
        }
      );

      return { html, codeBlocks };
    } catch (err) {
      return { html: `<p>${content}</p>`, codeBlocks: [] };
    }
  }, [content]);

  const renderHtml = () => {
    const parts: React.ReactNode[] = [];
    const segments = html.html.split(/(<div class="code-block-marker" data-index="(\d+)"><\/div>)/);
    
    let key = 0;
    for (let i = 0; i < segments.length; i++) {
      if (segments[i] === '<div class="code-block-marker" data-index="') {
        const index = parseInt(segments[i + 1]);
        const block = html.codeBlocks[index];
        if (block) {
          parts.push(
            <CodeBlock
              key={`code-${key++}`}
              code={block.code}
              language={block.language}
            />
          );
        }
        i += 2;
      } else if (segments[i]) {
        parts.push(
          <div
            key={`text-${key++}`}
            dangerouslySetInnerHTML={{ __html: segments[i] }}
          />
        );
      }
    }
    
    return parts;
  };

  return <div className="markdown-content">{renderHtml()}</div>;
};
