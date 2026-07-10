package com.analyzer.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    private String id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, name = "passwordHash")
    private String passwordHash;

    @Column(nullable = false)
    @Builder.Default
    private String role = "user";

    @Column(nullable = false, name = "createdAt")
    private LocalDateTime createdAt;
}
