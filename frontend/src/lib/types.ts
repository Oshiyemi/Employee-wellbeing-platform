export type AppRole = "admin" | "employee";

export type User = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  createdAt: string;
};

export type Recommendation = {
  id: string;
  category: string;
  title: string;
  description: string;
  priority: number;
  createdAt: string;
};

export type RecommendationSnapshot = {
  category: string;
  title: string;
  description: string;
  priority: number;
};

export type EmotionSummary = {
  status: string;
  analyzedFrames?: number;
  dominantEmotion?: string;
  emotions?: Record<string, number>;
  warnings?: string[];
  source?: string;
};

export type Entry = {
  id: string;
  moodScore: number;
  stressScore: number;
  sleepHours: number;
  energyScore: number;
  workloadScore: number;
  notes?: string;
  sentimentScore: number;
  riskScore: number;
  riskLevel: string;
  aiSummary: string;
  emotionSummary?: EmotionSummary | null;
  deepfaceStatus?: string | null;
  mediaType?: string | null;
  recommendationSnapshot?: RecommendationSnapshot[] | null;
  recommendations: Recommendation[];
  createdAt: string;
  updatedAt: string;
};

export type EmployeeOverview = {
  latestEntry: Entry | null;
  recentEntries: Entry[];
  recommendations: Recommendation[];
  stats: {
    totalCheckIns: number;
    averageRiskScore: number;
    latestTrend: string;
    latestRiskLevel: string;
  };
};

export type AdminOverview = {
  summary: {
    totalEmployees: number;
    submittedToday: number;
    averageRiskScore: number;
    criticalCount: number;
  };
  riskDistribution: Record<string, number>;
  trend: {
    date: string;
    averageRiskScore: number;
    submissions: number;
  }[];
  emotionSignals: Record<string, number>;
  highRiskEmployees: {
    id: string;
    fullName: string;
    email: string;
    riskScore: number;
    riskLevel: string;
    trend: string;
    createdAt: string | null;
  }[];
};

export type AdminEmployee = {
  id: string;
  fullName: string;
  email: string;
  totalCheckIns: number;
  averageRiskScore: number;
  latestRiskScore: number | null;
  latestRiskLevel: string;
  latestCheckInAt: string | null;
  trend: string;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type PaginatedHistory = {
  entries: Entry[];
  pagination: PaginationMeta;
};

export type PaginatedAdminEmployees = {
  employees: AdminEmployee[];
  pagination: PaginationMeta;
};

export type Session = {
  token: string;
  user: User;
};
