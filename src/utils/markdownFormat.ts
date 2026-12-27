export type InlineStyleSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
};

export type ManuscriptBlock =
  | { type: 'h1'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'numbered'; index: number; text: string }
  | { type: 'paragraph'; text: string };

export function parseInlineFormatting(raw: string): InlineStyleSegment[] {
  const segments: InlineStyleSegment[] = [];
  const tokenPattern =
    /(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|__[\s\S]+?__|<u>[\s\S]+?<\/u>|\*[^*\n]+?\*|_[^_\n]+?_)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index) });
    }

    const token = match[0];
    if (token.startsWith('***') && token.endsWith('***')) {
      segments.push({
        text: token.slice(3, -3),
        bold: true,
        italic: true,
      });
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      const inner = token.slice(2, -2);
      const parsedInner = parseInlineFormatting(inner);
      parsedInner.forEach((seg) =>
        segments.push({ ...seg, bold: true })
      );
    } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
      const inner = token.slice(3, -4);
      const parsedInner = parseInlineFormatting(inner);
      parsedInner.forEach((seg) =>
        segments.push({ ...seg, underline: true })
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      const inner = token.slice(1, -1);
      const parsedInner = parseInlineFormatting(inner);
      parsedInner.forEach((seg) =>
        segments.push({ ...seg, italic: true })
      );
    } else {
      segments.push({ text: token });
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text: raw }];
}

export function parseManuscriptBlocks(raw: string): ManuscriptBlock[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: ManuscriptBlock[] = [];
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    blocks.push({
      type: 'paragraph',
      text: paragraphLines.join('\n'),
    });
    paragraphLines = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const h1Match = /^#\s+(.*)$/.exec(trimmed);
    if (h1Match) {
      flushParagraph();
      blocks.push({ type: 'h1', text: h1Match[1].trim() });
      continue;
    }

    const h2Match = /^##\s+(.*)$/.exec(trimmed);
    if (h2Match) {
      flushParagraph();
      blocks.push({ type: 'h2', text: h2Match[1].trim() });
      continue;
    }

    const h3Match = /^###\s+(.*)$/.exec(trimmed);
    if (h3Match) {
      flushParagraph();
      blocks.push({ type: 'h3', text: h3Match[1].trim() });
      continue;
    }

    const quoteMatch = /^>\s?(.*)$/.exec(trimmed);
    if (quoteMatch) {
      flushParagraph();
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'blockquote') {
        prev.text = `${prev.text}\n${quoteMatch[1]}`;
      } else {
        blocks.push({ type: 'blockquote', text: quoteMatch[1] });
      }
      continue;
    }

    const bulletMatch = /^[-*]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      blocks.push({ type: 'bullet', text: bulletMatch[1].trim() });
      continue;
    }

    const numberedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
    if (numberedMatch) {
      flushParagraph();
      blocks.push({
        type: 'numbered',
        index: Number.parseInt(numberedMatch[1], 10) || 1,
        text: numberedMatch[2].trim(),
      });
      continue;
    }

    paragraphLines.push(rawLine);
  }

  flushParagraph();
  return blocks;
}

export function applyInlineWrap(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  prefix: string,
  suffix: string,
  placeholder: string
): { nextText: string; nextStart: number; nextEnd: number } {
  const before = text.slice(0, selectionStart);
  const selected = text.slice(selectionStart, selectionEnd);
  const after = text.slice(selectionEnd);

  // Toggle off if already wrapped directly inside selection
  if (
    selected.startsWith(prefix) &&
    selected.endsWith(suffix) &&
    selected.length >= prefix.length + suffix.length
  ) {
    const unwrapped = selected.slice(prefix.length, selected.length - suffix.length);
    return {
      nextText: `${before}${unwrapped}${after}`,
      nextStart: selectionStart,
      nextEnd: selectionStart + unwrapped.length,
    };
  }

  // Toggle off if prefix/suffix sit immediately outside selection
  if (before.endsWith(prefix) && after.startsWith(suffix)) {
    const newBefore = before.slice(0, before.length - prefix.length);
    const newAfter = after.slice(suffix.length);
    return {
      nextText: `${newBefore}${selected}${newAfter}`,
      nextStart: newBefore.length,
      nextEnd: newBefore.length + selected.length,
    };
  }

  const content = selected || placeholder;
  const nextText = `${before}${prefix}${content}${suffix}${after}`;
  const nextStart = selectionStart + prefix.length;
  return {
    nextText,
    nextStart,
    nextEnd: nextStart + content.length,
  };
}

export function applyLinePrefix(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  mode: 'h1' | 'h2' | 'blockquote' | 'bullet' | 'numbered'
): { nextText: string; nextStart: number; nextEnd: number } {
  const lineStart = text.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
  const lineEndRaw = text.indexOf('\n', selectionEnd);
  const lineEnd = lineEndRaw === -1 ? text.length : lineEndRaw;

  const targetSlice = text.slice(lineStart, lineEnd);
  const lines = targetSlice.split('\n');

  const stripHeading = (line: string) => line.replace(/^#{1,3}\s+/, '');
  const stripQuote = (line: string) => line.replace(/^>\s?/, '');
  const stripBullet = (line: string) => line.replace(/^[-*]\s+/, '');
  const stripNumber = (line: string) => line.replace(/^\d+\.\s+/, '');

  const updatedLines = lines.map((line, index) => {
    if (mode === 'h1') {
      return /^#\s+/.test(line) ? stripHeading(line) : `# ${stripHeading(line)}`;
    }
    if (mode === 'h2') {
      return /^##\s+/.test(line) ? stripHeading(line) : `## ${stripHeading(line)}`;
    }
    if (mode === 'blockquote') {
      return /^>\s?/.test(line) ? stripQuote(line) : `> ${stripQuote(line)}`;
    }
    if (mode === 'bullet') {
      return /^[-*]\s+/.test(line)
        ? stripBullet(line)
        : `- ${stripNumber(stripBullet(line))}`;
    }
    return /^\d+\.\s+/.test(line)
      ? stripNumber(line)
      : `${index + 1}. ${stripBullet(stripNumber(line))}`;
  });

  const replacement = updatedLines.join('\n');
  const nextText = `${text.slice(0, lineStart)}${replacement}${text.slice(lineEnd)}`;
  return {
    nextText,
    nextStart: lineStart,
    nextEnd: lineStart + replacement.length,
  };
}

export function estimateReadingTimeMinutes(wordCount: number): string {
  if (wordCount <= 0) return '0 mnt baca';
  const minutes = wordCount / 200;
  if (minutes < 1) return '< 1 mnt baca';
  return `~${Math.ceil(minutes)} mnt baca`;
}
