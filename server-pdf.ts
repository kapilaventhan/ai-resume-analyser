import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');

/**
 * Robustly parses uploaded file data and extracts clean textual content.
 * Supports PDF files via 'pdf-parse' and decodes plain text/other files cleanly.
 * 
 * @param base64Data The data URI or raw base64 string from the frontend upload
 * @param fileName The uploaded file name to verify extensions
 * @param mimeType The file mime type
 * @returns Clean extracted text from the file
 */
export async function extractTextFromFile(base64Data: string, fileName: string, mimeType: string): Promise<string> {
  if (!base64Data) {
    throw new Error('No file content data received.');
  }

  // Remove data URI prefix if present (e.g. "data:application/pdf;base64,")
  let base64Content = base64Data;
  const commaIndex = base64Data.indexOf(',');
  if (commaIndex !== -1) {
    base64Content = base64Data.substring(commaIndex + 1);
  }

  const buffer = Buffer.from(base64Content, 'base64');
  if (buffer.length === 0) {
    throw new Error('Decoded file buffer is empty.');
  }

  const isPdf = mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    try {
      console.log(`[PDF] Extracting text from PDF: "${fileName}" (${buffer.length} bytes)...`);
      const parsed = await pdf(buffer);
      const text = parsed.text || '';
      
      // Clean up multiple spaces, empty lines, and format nicely
      const cleanedText = text
        .replace(/\r\n/g, '\n')
        .replace(/\t/g, ' ')
        .replace(/ +/g, ' ')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .join('\n');

      if (!cleanedText.trim()) {
        throw new Error('PDF file was read but no text could be extracted (it might be scanned or empty).');
      }

      console.log(`[PDF] Extracted ${cleanedText.length} characters of clean text from PDF.`);
      return cleanedText;
    } catch (err: any) {
      console.error('[PDF] PDF parsing failed:', err.message);
      throw new Error(`PDF text extraction failed: ${err.message}. Please upload a standard text-based PDF or paste raw text.`);
    }
  } else {
    // Treat as plain text UTF-8 fallback
    try {
      console.log(`[TXT] Reading file as plain text: "${fileName}"...`);
      const text = buffer.toString('utf-8');
      
      // Validate utf-8 decode
      if (!text.trim()) {
        throw new Error('Plain text file appears to be empty.');
      }
      
      return text;
    } catch (err: any) {
      console.error('[TXT] Plain text decoding failed:', err.message);
      throw new Error(`Failed to decode plain text file: ${err.message}`);
    }
  }
}
