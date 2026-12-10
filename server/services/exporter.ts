import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ResumeSections } from '../../src/types/resume.ts';

function sectionHeading(title: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 80 },
    border: {
      bottom: {
        color: 'CBD5E1',
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 22,
        color: '0F172A',
        font: 'Calibri',
      }),
    ],
  });
}

function parseDataUrlImage(
  dataUrl?: string
): { buffer: Buffer; type: 'png' | 'jpg' } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  const rawType = match[1].toLowerCase();
  const type: 'png' | 'jpg' = rawType === 'png' ? 'png' : 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) return null;
  return { buffer, type };
}

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

export async function generateResumeDocx(sections: ResumeSections): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];

  const name = sections.contact?.name?.trim() || 'Student Resume';
  const contactBits = [
    sections.contact?.email?.trim(),
    sections.contact?.phone?.trim(),
    ...(sections.contact?.links || []).map((l) => l.trim()),
  ].filter(Boolean);

  const parsedImage = parseDataUrlImage(sections.contact?.photoDataUrl);

  const nameParagraph = new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { after: 40 },
    children: [
      new TextRun({
        text: name,
        bold: true,
        size: 32,
        color: '0F172A',
        font: 'Calibri',
      }),
    ],
  });

  const contactParagraph =
    contactBits.length > 0
      ? new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: contactBits.join('  |  '),
              size: 20,
              color: '475569',
              font: 'Calibri',
            }),
          ],
        })
      : null;

  if (parsedImage) {
    const headerTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: NO_BORDER.top,
        bottom: NO_BORDER.bottom,
        left: NO_BORDER.left,
        right: NO_BORDER.right,
        insideHorizontal: NO_BORDER.top,
        insideVertical: NO_BORDER.top,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 80, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: contactParagraph ? [nameParagraph, contactParagraph] : [nameParagraph],
            }),
            new TableCell({
              width: { size: 20, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new ImageRun({
                      data: parsedImage.buffer,
                      type: parsedImage.type,
                      transformation: { width: 78, height: 78 },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    children.push(headerTable);
  } else {
    children.push(nameParagraph);
    if (contactParagraph) children.push(contactParagraph);
  }

  if (sections.summary?.trim()) {
    children.push(sectionHeading('Summary'));
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: sections.summary.trim(),
            size: 21,
            color: '1E293B',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const validEdu = (sections.education || []).filter((e) => e.trim());
  if (validEdu.length > 0) {
    children.push(sectionHeading('Education'));
    for (const item of validEdu) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: item.trim(),
              size: 21,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  const validSkills = (sections.skills || []).filter((s) => s.trim());
  if (validSkills.length > 0) {
    children.push(sectionHeading('Skills'));
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: validSkills.join(', '),
            size: 21,
            color: '1E293B',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const validExp = (sections.experience || []).filter(
    (e) => e.title.trim() || e.bullets.some((b) => b.trim())
  );
  if (validExp.length > 0) {
    children.push(sectionHeading('Experience'));
    for (const entry of validExp) {
      if (entry.title.trim()) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [
              new TextRun({
                text: entry.title.trim(),
                bold: true,
                size: 22,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      for (const bullet of entry.bullets.filter((b) => b.trim())) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: bullet.trim(),
                size: 21,
                color: '1E293B',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }
  }

  const validProjects = (sections.projects || []).filter(
    (p) => p.title.trim() || p.bullets.some((b) => b.trim())
  );
  if (validProjects.length > 0) {
    children.push(sectionHeading('Projects'));
    for (const entry of validProjects) {
      if (entry.title.trim()) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [
              new TextRun({
                text: entry.title.trim(),
                bold: true,
                size: 22,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      for (const bullet of entry.bullets.filter((b) => b.trim())) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: bullet.trim(),
                size: 21,
                color: '1E293B',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
