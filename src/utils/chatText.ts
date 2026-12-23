/**
 * Claude's answers use a little Markdown: headings, lists, **bold** and
 * links. This turns such text into blocks the chat can show without a
 * Markdown library.
 */

export interface ChatSpan {
  text: string;
  bold?: boolean;
  /** Set for links: the address that opens on tap. */
  url?: string;
}

export interface ChatBlock {
  kind: 'heading' | 'bullet' | 'numbered' | 'paragraph';
  /** The number of a numbered list item, e.g. "2". */
  marker?: string;
  spans: ChatSpan[];
}

// [text](https://...), **bold** or a bare https:// address
const INLINE =
  /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

export function parseInline(line: string): ChatSpan[] {
  const spans: ChatSpan[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) {
      spans.push({ text: line.slice(last, start) });
    }
    const [, linkText, linkUrl, boldText, bareUrl] = match;
    if (linkUrl) {
      spans.push({ text: linkText, url: linkUrl });
    } else if (boldText) {
      spans.push({ text: boldText, bold: true });
    } else if (bareUrl) {
      spans.push({ text: bareUrl, url: bareUrl });
    }
    last = start + match[0].length;
  }
  if (last < line.length) {
    spans.push({ text: line.slice(last) });
  }
  return spans;
}

export function parseChatText(text: string): ChatBlock[] {
  const blocks: ChatBlock[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || /^(-{3,}|\*{3,})$/.test(line)) {
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (heading) {
      // A heading is bold anyway; drop ** around it
      blocks.push({
        kind: 'heading',
        spans: parseInline(heading[1].replace(/\*\*/g, '')),
      });
    } else if (bullet) {
      blocks.push({ kind: 'bullet', spans: parseInline(bullet[1]) });
    } else if (numbered) {
      blocks.push({
        kind: 'numbered',
        marker: numbered[1],
        spans: parseInline(numbered[2]),
      });
    } else {
      blocks.push({ kind: 'paragraph', spans: parseInline(line) });
    }
  }
  return blocks;
}
