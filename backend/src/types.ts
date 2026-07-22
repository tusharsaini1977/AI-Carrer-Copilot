export type TargetRole =
  | "AI Engineer"
  | "Machine Learning Engineer"
  | "Data Scientist"
  | "Prompt Engineer"
  | "Cloud Engineer"
  | "Cybersecurity Analyst";

export interface UserProfile {
  uid: string;
  email: string;
  name?: string;
  targetRole?: TargetRole;
  createdAt?: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  duration: string;
  description: string;
}

export interface EducationItem {
  degree: string;
  fieldOfStudy: string;
  school: string;
  graduationYear: string;
}

export interface CareerProfileData {
  userId: string;
  targetRole?: TargetRole;
  skills: string[];
  technologies: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  updatedAt: string;
}

export interface ResumeData {
  userId: string;
  fileName: string;
  uploadTime: string;
  extractedText: string;
  score: number;
  suggestions: string[];
  missingInfo: string[];
  skills: string[];
  technologies: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
}

export interface Certification {
  userId: string;
  name: string;
  provider: string;
  targetRole: string;
  status: "Recommended" | "In Progress" | "Completed";
  id?: string;
}

export interface SkillGapItem {
  skill: string;
  importance: "High" | "Medium" | "Low";
  status: "Missing" | "Partial" | "Sufficient";
  recommendation: string;
}

export interface SkillAssessment {
  userId: string;
  targetRole: TargetRole;
  skillGaps: SkillGapItem[];
  score: number; // overall career readiness index (0-100)
  evaluatedAt: string;
  id?: string;
}

export interface LearningProgress {
  userId: string;
  itemId: string;
  title: string;
  type: "course" | "project" | "certification" | "concept";
  status: "Not Started" | "In Progress" | "Completed";
  updatedAt: string;
  id?: string;
}

export interface ChatMessage {
  id?: string;
  userId: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

export interface RoadmapStep {
  id: string;
  title: string;
  description: string;
  duration: string;
  topics: string[];
  recommendedCourses: string[];
  recommendedProjects: { title: string; description: string; difficulty: string }[];
  certifications: string[];
  status: "Not Started" | "In Progress" | "Completed";
}

export interface Roadmap {
  userId: string;
  targetRole: TargetRole;
  generatedAt: string;
  steps: RoadmapStep[];
  id?: string;
}

// RAG Search interfaces
export interface KnowledgeSource {
  title: string;
  category: string;
  content: string;
  url: string;
}
