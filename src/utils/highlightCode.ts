import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('cs', csharp);
hljs.registerLanguage('css', css);
hljs.registerLanguage('go', go);
hljs.registerLanguage('java', java);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('jsx', javascript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('rs', rust);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('yaml', yaml);

/**
 * Splits highlight.js HTML output into individual lines while preserving
 * open <span ...> tags across line breaks so every line has valid, balanced HTML.
 */
export function splitHighlightedHtmlByLines(html: string): string[] {
  const rawLines = html.split('\n');
  const result: string[] = [];
  let openTags: string[] = [];

  for (const rawLine of rawLines) {
    const prefix = openTags.join('');
    const tagRegex = /<\/?span(?:\s+[^>]*)?>/g;
    let match: RegExpExecArray | null;
    const nextOpenTags = [...openTags];

    while ((match = tagRegex.exec(rawLine)) !== null) {
      const tag = match[0];
      if (tag.startsWith('</')) {
        nextOpenTags.pop();
      } else {
        nextOpenTags.push(tag);
      }
    }

    const suffix = '</span>'.repeat(nextOpenTags.length);
    result.push(`${prefix}${rawLine}${suffix}`);
    openTags = nextOpenTags;
  }

  return result;
}

export function highlightCodeToLines(code: string, language: string): string[] {
  const normalized = language.trim().toLowerCase();
  let highlightedHtml: string;

  try {
    if (normalized && hljs.getLanguage(normalized)) {
      highlightedHtml = hljs.highlight(code, { language: normalized, ignoreIllegals: true }).value;
    } else {
      highlightedHtml = hljs.highlightAuto(code).value;
    }
  } catch {
    highlightedHtml = escapeHtml(code);
  }

  return splitHighlightedHtmlByLines(highlightedHtml);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
