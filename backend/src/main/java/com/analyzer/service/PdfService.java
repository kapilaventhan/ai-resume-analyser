package com.analyzer.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Service
public class PdfService {

    public String extractText(String base64Data, String fileName, String mimeType) throws IOException {
        if (base64Data == null || base64Data.isBlank()) {
            throw new IllegalArgumentException("No file content data received.");
        }

        // Clean up data URI prefix
        String base64Content = base64Data;
        int commaIndex = base64Data.indexOf(',');
        if (commaIndex != -1) {
            base64Content = base64Data.substring(commaIndex + 1);
        }

        byte[] decodedBytes = Base64.getDecoder().decode(base64Content.trim());
        if (decodedBytes.length == 0) {
            throw new IllegalArgumentException("Decoded file buffer is empty.");
        }

        boolean isPdf = (mimeType != null && mimeType.equals("application/pdf")) 
                || (fileName != null && fileName.toLowerCase().endsWith(".pdf"));

        if (isPdf) {
            try (PDDocument document = Loader.loadPDF(decodedBytes)) {
                PDFTextStripper stripper = new PDFTextStripper();
                String rawText = stripper.getText(document);
                
                if (rawText == null || rawText.isBlank()) {
                    throw new IOException("PDF file was read but no text could be extracted.");
                }

                return cleanText(rawText);
            } catch (Exception e) {
                throw new IOException("PDF text extraction failed: " + e.getMessage(), e);
            }
        } else {
            // Text files fallback
            try {
                return new String(decodedBytes, StandardCharsets.UTF_8);
            } catch (Exception e) {
                throw new IOException("Failed to decode plain text file: " + e.getMessage(), e);
            }
        }
    }

    private String cleanText(String text) {
        return text.replace("\r\n", "\n")
                   .replace("\t", " ")
                   .replaceAll(" +", " ")
                   .replaceAll("(?m)^[ \t]*\r?\n", "") // remove empty lines
                   .trim();
    }
}
