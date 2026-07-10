export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  text: string;
  uploadedAt: string;
}

export interface RecommendedJob {
  jobTitle: string;
  matchPercentage: number;
  requiredSkills: string[];
  missingSkills: string[];
}

export interface Analysis {
  id: string;
  resumeId: string;
  userId: string;
  atsScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  missingSkills: string[];
  grammarSuggestions: string[];
  projectSuggestions: string[];
  recommendedJobs: RecommendedJob[];
  improvedSummary: string;
  improvedProjects?: string;
  improvedSkills?: string;
  improvedAchievements?: string;
  improvedStrengths?: string;
  overallFeedback: string;
  analyzedAt: string;
}

export interface HistoryItem {
  id: string;
  resumeId: string;
  fileName: string;
  atsScore: number;
  analyzedAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalResumes: number;
  totalAnalyses: number;
  averageAtsScore: number;
  atsDistribution: {
    green: number; // 80-100
    yellow: number; // 50-79
    red: number; // 0-49
  };
  skillFrequency: { name: string; count: number }[];
}
