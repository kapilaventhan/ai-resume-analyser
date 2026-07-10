-- Database Schema for AI Resume Analyzer
-- Compatible with MySQL 5.7+ and 8.0+

CREATE DATABASE IF NOT EXISTS `resume_analyzer`;
USE `resume_analyzer`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(255) PRIMARY KEY,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `passwordHash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'user',
  `createdAt` DATETIME NOT NULL,
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Resumes Table
CREATE TABLE IF NOT EXISTS `resumes` (
  `id` VARCHAR(255) PRIMARY KEY,
  `userId` VARCHAR(255) NOT NULL,
  `fileName` VARCHAR(255) NOT NULL,
  `fileType` VARCHAR(100) NOT NULL,
  `fileSize` INT NOT NULL,
  `text` LONGTEXT NOT NULL,
  `uploadedAt` DATETIME NOT NULL,
  FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_resumes_userId` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Analyses Table
CREATE TABLE IF NOT EXISTS `analyses` (
  `id` VARCHAR(255) PRIMARY KEY,
  `resumeId` VARCHAR(255) NOT NULL,
  `userId` VARCHAR(255) NOT NULL,
  `atsScore` INT NOT NULL,
  `summary` TEXT NOT NULL,
  `strengths` TEXT NOT NULL,
  `weaknesses` TEXT NOT NULL,
  `missingSkills` TEXT NOT NULL,
  `grammarSuggestions` TEXT NOT NULL,
  `projectSuggestions` TEXT NOT NULL,
  `recommendedJobs` TEXT NOT NULL,
  `improvedSummary` TEXT,
  `improvedProjects` TEXT,
  `improvedSkills` TEXT,
  `improvedAchievements` TEXT,
  `improvedStrengths` TEXT,
  `overallFeedback` TEXT,
  `analyzedAt` DATETIME NOT NULL,
  FOREIGN KEY (`resumeId`) REFERENCES `resumes` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_analyses_userId` (`userId`),
  INDEX `idx_analyses_resumeId` (`resumeId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial demo accounts
INSERT INTO `users` (`id`, `email`, `name`, `passwordHash`, `role`, `createdAt`)
VALUES 
  ('admin-id-1', 'admin@analyzer.ai', 'System Admin', '6fe3ea8bcf9a4fb1f4788880e61ecb7d60ff424c810842fe31e50f55cf55d045', 'admin', NOW()),
  ('demo-id-2', 'demo@analyzer.ai', 'Alex Developer', '2704bc7a1a084c8a0cf786963f4586df3887d1dfc889ef51f6521bead9f57ebf', 'user', NOW())
ON DUPLICATE KEY UPDATE `id`=`id`;
