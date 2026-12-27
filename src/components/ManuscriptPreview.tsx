import React from 'react';
import {
  parseInlineFormatting,
  parseManuscriptBlocks,
} from '../utils/markdownFormat';

interface ManuscriptPreviewProps {
  content: string;
  isFocusMode: boolean;
}

function renderInlineNodes(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const output: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      output.push(<br key={`br-${lineIdx}`} />);
    }
    const segments = parseInlineFormatting(line);
    segments.forEach((seg, segIdx) => {
      let node: React.ReactNode = seg.text;
      if (seg.underline) {
        node = (
          <u key={`u-${lineIdx}-${segIdx}`} className="underline underline-offset-4">
            {node}
          </u>
        );
      }
      if (seg.italic) {
        node = (
          <em key={`i-${lineIdx}-${segIdx}`} className="italic">
            {node}
          </em>
        );
      }
      if (seg.bold) {
        node = (
          <strong key={`b-${lineIdx}-${segIdx}`} className="font-semibold text-[var(--text-primary)]">
            {node}
          </strong>
        );
      }
      output.push(<React.Fragment key={`f-${lineIdx}-${segIdx}`}>{node}</React.Fragment>);
    });
  });

  return output;
}

export function ManuscriptPreview({
  content,
  isFocusMode,
}: ManuscriptPreviewProps) {
  const blocks = parseManuscriptBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="py-10 text-center text-sm italic text-[var(--text-muted)]">
        Belum ada teks naskah untuk dipratinjau.
      </p>
    );
  }

  return (
    <article
      className={`space-y-4 leading-[1.85] text-[var(--text-secondary)] ${
        isFocusMode ? 'mx-auto max-w-2xl py-6 text-[17px]' : 'py-2 text-sm'
      }`}
    >
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'h1':
            return (
              <h2
                key={index}
                className="pt-4 font-serif text-2xl font-bold leading-snug tracking-tight text-[var(--text-primary)]"
              >
                {renderInlineNodes(block.text)}
              </h2>
            );
          case 'h2':
            return (
              <h3
                key={index}
                className="pt-3 font-serif text-xl font-semibold leading-snug text-[var(--text-primary)]"
              >
                {renderInlineNodes(block.text)}
              </h3>
            );
          case 'h3':
            return (
              <h4
                key={index}
                className="pt-2 font-serif text-lg font-semibold leading-snug text-[var(--text-primary)]"
              >
                {renderInlineNodes(block.text)}
              </h4>
            );
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className="border-l-2 border-[var(--border-strong)] pl-4 italic text-[var(--text-muted)]"
              >
                {renderInlineNodes(block.text)}
              </blockquote>
            );
          case 'bullet':
            return (
              <div key={index} className="flex gap-2.5 pl-2">
                <span aria-hidden="true" className="text-[var(--accent)]">
                  ·
                </span>
                <p className="flex-1">{renderInlineNodes(block.text)}</p>
              </div>
            );
          case 'numbered':
            return (
              <div key={index} className="flex gap-2.5 pl-2">
                <span className="font-mono text-xs leading-[1.9] text-[var(--accent)]">
                  {block.index}.
                </span>
                <p className="flex-1">{renderInlineNodes(block.text)}</p>
              </div>
            );
          case 'paragraph':
          default:
            return (
              <p key={index} className="text-[var(--text-primary)]/90">
                {renderInlineNodes(block.text)}
              </p>
            );
        }
      })}
    </article>
  );
}
