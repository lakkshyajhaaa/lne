import { CanvasDocument } from '../model/types.js';
import { exportToJpgDataUrl, ImageExportOptions } from './png-export.js';

/**
 * Zero-dependency PDF 1.4 generator that embeds a JPEG image into a clean, standalone PDF.
 */
export function createPdfFromJpeg(
  jpegDataUrl: string,
  _title?: string
): Uint8Array {
  // Strip data URL header
  const base64Data = jpegDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
  const binaryString =
    typeof atob !== 'undefined'
      ? atob(base64Data)
      : typeof Buffer !== 'undefined'
      ? Buffer.from(base64Data, 'base64').toString('binary')
      : '';

  const jpegLen = binaryString.length;
  const jpegBytes = new Uint8Array(jpegLen);
  for (let i = 0; i < jpegLen; i++) {
    jpegBytes[i] = binaryString.charCodeAt(i);
  }

  // Extract JPEG dimensions from SOF0/SOF2 marker
  let width = 800;
  let height = 600;
  for (let i = 0; i < jpegLen - 8; i++) {
    if (jpegBytes[i] === 0xff && (jpegBytes[i + 1] === 0xc0 || jpegBytes[i + 1] === 0xc2)) {
      height = (jpegBytes[i + 5] << 8) | jpegBytes[i + 6];
      width = (jpegBytes[i + 7] << 8) | jpegBytes[i + 8];
      break;
    }
  }

  // Convert dimensions to PDF points (72 points per inch)
  const ptWidth = Math.max(100, Math.round((width / 2) * 0.75));
  const ptHeight = Math.max(100, Math.round((height / 2) * 0.75));

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLength = 0;

  function pushString(str: string) {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteLength += bytes.length;
  }

  function pushBytes(bytes: Uint8Array) {
    chunks.push(bytes);
    byteLength += bytes.length;
  }

  function startObject(objNum: number) {
    offsets[objNum] = byteLength;
    pushString(`${objNum} 0 obj\n`);
  }

  function endObject() {
    pushString('endobj\n');
  }

  // Header
  pushString('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Object 1: Catalog
  startObject(1);
  pushString('<< /Type /Catalog /Pages 2 0 R >>\n');
  endObject();

  // Object 2: Pages
  startObject(2);
  pushString('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n');
  endObject();

  // Object 3: Page
  startObject(3);
  pushString(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptWidth} ${ptHeight}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\n`);
  endObject();

  // Object 4: Image XObject
  startObject(4);
  pushString(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegLen} >>\nstream\n`);
  pushBytes(jpegBytes);
  pushString('\nendstream\n');
  endObject();

  // Object 5: Content stream (scale and paint image)
  const contentStream = `q\n${ptWidth} 0 0 ${ptHeight} 0 0 cm\n/Im1 Do\nQ\n`;
  const contentLen = encoder.encode(contentStream).length;
  startObject(5);
  pushString(`<< /Length ${contentLen} >>\nstream\n${contentStream}endstream\n`);
  endObject();

  // Cross-reference table
  const xrefOffset = byteLength;
  pushString('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    const offStr = String(offsets[i]).padStart(10, '0');
    pushString(`${offStr} 00000 n \n`);
  }

  // Trailer
  pushString(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  // Concatenate
  const result = new Uint8Array(byteLength);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }

  return result;
}

export function downloadPdf(pdfBytes: Uint8Array, filename: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Renders document to a PDF byte array
 */
export async function exportToPdf(
  doc: CanvasDocument,
  options: ImageExportOptions = {}
): Promise<Uint8Array> {
  const bg = options.background ?? '#FFFFFF';
  const dataUrl = await exportToJpgDataUrl(doc, {
    scale: options.scale ?? 2,
    background: bg === 'transparent' ? '#FFFFFF' : bg,
    quality: options.quality ?? 0.95,
  });

  if (!dataUrl) {
    return new Uint8Array(0);
  }

  return createPdfFromJpeg(dataUrl, doc.metadata.title);
}
