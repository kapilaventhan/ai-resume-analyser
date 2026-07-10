package com.analyzer.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UploadRequest {
    @NotBlank(message = "File name is required")
    private String fileName;

    private String fileType;
    private Integer fileSize;
    
    // Base64 file data string (for PDF/DOCX)
    private String fileData;

    // Optional direct text block fallback
    private String text;
}
