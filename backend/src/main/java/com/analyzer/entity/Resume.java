package com.analyzer.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "resumes")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Resume {

    @Id
    private String id;

    @Column(nullable = false, name = "userId")
    private String userId;

    @Column(nullable = false, name = "fileName")
    private String fileName;

    @Column(nullable = false, name = "fileType")
    private String fileType;

    @Column(nullable = false, name = "fileSize")
    private Integer fileSize;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String text;

    @Column(nullable = false, name = "uploadedAt")
    private LocalDateTime uploadedAt;
}
