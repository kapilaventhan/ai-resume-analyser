package com.analyzer.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AnalysisRequest {
    @NotBlank(message = "Resume ID is required")
    private String resumeId;

    @NotBlank(message = "Text is required")
    private String text;
}
