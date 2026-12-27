import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  TextRun,
  UnderlineType,
} from 'docx';
import { saveAs } from 'file-saver';
import { Project, StoryNode } from '../types';
import { sortNodesByOrder } from './storage';
import { parseInlineFormatting, parseManuscriptBlocks } from './markdownFormat';

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-_]/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return cleaned || 'naskah';
}

function buildInlineRuns(
  text: string,
  options: {
    size?: number;
    color?: string;
    bold?: boolean;
    italics?: boolean;
    font?: string;
  } = {}
): TextRun[] {
  const font = options.font ?? 'Georgia';
  const size = options.size ?? 23;
  const lines = text.split('\n');
  const runs: TextRun[] = [];

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      runs.push(new TextRun({ break: 1 }));
    }
    const segments = parseInlineFormatting(line);
    for (const seg of segments) {
      runs.push(
        new TextRun({
          text: seg.text,
          font,
          size,
          color: options.color,
          bold: Boolean(options.bold || seg.bold),
          italics: Boolean(options.italics || seg.italic),
          underline: seg.underline ? { type: UnderlineType.SINGLE } : undefined,
        })
      );
    }
  });

  return runs;
}

function buildRichParagraphs(text: string): Paragraph[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [
      new Paragraph({
        spacing: { after: 220, line: 360 },
        children: [
          new TextRun({
            text: '(Belum ada teks naskah untuk bab ini.)',
            italics: true,
            color: '737373',
            font: 'Georgia',
            size: 22,
          }),
        ],
      }),
    ];
  }

  const blocks = parseManuscriptBlocks(normalized);
  return blocks.map((block) => {
    switch (block.type) {
      case 'h1':
        return new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 320, after: 140, line: 320 },
          children: buildInlineRuns(block.text, {
            size: 28,
            bold: true,
            color: '111111',
          }),
        });
      case 'h2':
        return new Paragraph({
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 260, after: 120, line: 320 },
          children: buildInlineRuns(block.text, {
            size: 25,
            bold: true,
            color: '222222',
          }),
        });
      case 'h3':
        return new Paragraph({
          spacing: { before: 220, after: 100, line: 320 },
          children: buildInlineRuns(block.text, {
            size: 23,
            bold: true,
            color: '333333',
          }),
        });
      case 'blockquote':
        return new Paragraph({
          indent: { left: 560, right: 360 },
          spacing: { before: 140, after: 220, line: 360 },
          border: {
            left: {
              style: BorderStyle.SINGLE,
              size: 12,
              space: 12,
              color: '525252',
            },
          },
          children: buildInlineRuns(block.text, {
            size: 22,
            italics: true,
            color: '404040',
          }),
        });
      case 'bullet':
        return new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 120, line: 360 },
          children: buildInlineRuns(block.text, {
            size: 23,
            color: '171717',
          }),
        });
      case 'numbered':
        return new Paragraph({
          indent: { left: 420, hanging: 240 },
          spacing: { after: 120, line: 360 },
          children: [
            new TextRun({
              text: `${block.index}. `,
              font: 'Georgia',
              size: 23,
              bold: true,
              color: '262626',
            }),
            ...buildInlineRuns(block.text, {
              size: 23,
              color: '171717',
            }),
          ],
        });
      case 'paragraph':
      default:
        return new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 220, line: 360 },
          children: buildInlineRuns(block.text, {
            size: 23,
            color: '171717',
          }),
        });
    }
  });
}

function buildChapterSections(
  node: StoryNode,
  includePageBreakBefore: boolean
): Paragraph[] {
  const items: Paragraph[] = [];

  if (includePageBreakBefore) {
    items.push(
      new Paragraph({
        children: [new PageBreak()],
      })
    );
  }

  const chapterHeading = `Bab ${node.orderIndex}: ${node.title || 'Tanpa Judul'}`;
  items.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 120 },
      children: [
        new TextRun({
          text: chapterHeading,
          bold: true,
          font: 'Georgia',
          size: 34,
          color: '111111',
        }),
      ],
    })
  );

  if (node.timelineLabel?.trim()) {
    items.push(
      new Paragraph({
        spacing: { after: 260 },
        children: [
          new TextRun({
            text: node.timelineLabel.trim(),
            italics: true,
            font: 'Georgia',
            size: 20,
            color: '555555',
          }),
        ],
      })
    );
  }

  const hasManuscript = Boolean(node.manuscript?.trim());
  const bodyText = hasManuscript ? node.manuscript ?? '' : node.synopsis ?? '';

  if (!hasManuscript && node.synopsis?.trim()) {
    items.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: 'Sinopsis (Draf naskah belum ditulis):',
            italics: true,
            font: 'Georgia',
            size: 20,
            color: '666666',
          }),
        ],
      })
    );
  }

  items.push(...buildRichParagraphs(bodyText));
  return items;
}

export async function exportChapterToDocx(
  node: StoryNode,
  projectTitle?: string
): Promise<void> {
  const children: Paragraph[] = [];

  if (projectTitle?.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: projectTitle.trim().toUpperCase(),
            font: 'Arial',
            size: 18,
            color: '666666',
          }),
        ],
      })
    );
  }

  children.push(...buildChapterSections(node, false));

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `${sanitizeFileName(
    projectTitle
      ? `${projectTitle}-bab-${node.orderIndex}-${node.title}`
      : `bab-${node.orderIndex}-${node.title}`
  )}.docx`;
  saveAs(blob, fileName);
}

export async function exportFullManuscriptToDocx(
  project: Project
): Promise<void> {
  const sortedNodes = sortNodesByOrder(project.nodes);
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 2600, after: 220 },
      children: [
        new TextRun({
          text: project.title || 'Naskah Tanpa Judul',
          bold: true,
          font: 'Georgia',
          size: 54,
          color: '111111',
        }),
      ],
    }),
  ];

  if (project.genre?.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 },
        children: [
          new TextRun({
            text: project.genre.trim().toUpperCase(),
            font: 'Arial',
            size: 20,
            color: '666666',
          }),
        ],
      })
    );
  }

  if (project.description?.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400, line: 340 },
        children: [
          new TextRun({
            text: project.description.trim(),
            italics: true,
            font: 'Georgia',
            size: 22,
            color: '444444',
          }),
        ],
      })
    );
  }

  if (sortedNodes.length === 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400 },
        children: [
          new TextRun({
            text: '(Belum ada bab dalam proyek ini.)',
            italics: true,
            font: 'Georgia',
            size: 22,
            color: '737373',
          }),
        ],
      })
    );
  } else {
    sortedNodes.forEach((node) => {
      children.push(...buildChapterSections(node, true));
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `${sanitizeFileName(project.title || 'naskah-lengkap')}-naskah.docx`;
  saveAs(blob, fileName);
}
