export type AppRole = "admin" | "employee";

export type User = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  department: string | null;
  status: "active" | "deactivated";
  isDemo: boolean;
  demoExpiresAt: string | null;
  createdAt: string;
  company: {
    id: string;
    name: string;
  };
};

export type Session = {
  token: string;
  user: User;
  demo?: {
    companyId: string;
    expiresAt: string;
  };
};

export type Notification = {
  id: string;
  message: string;
  type: string;
  readStatus: boolean;
  createdAt: string;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type ExperimentalEmotionSummary = {
  status: string;
  analyzedFrames?: number;
  dominantEmotion?: string;
  emotions?: Record<string, number>;
  warnings?: string[];
  source?: string;
};

export type CheckInEntry = {
  id: string;
  stressLevel: number;
  moodLevel: number;
  workloadLevel: number;
  sleepHours: number;
  workLifeBalanceRating: number;
  jobSatisfaction: number;
  supportNeeded: boolean;
  notes?: string | null;
  wellbeingScore: number;
  burnoutRisk: string;
  recommendation: string;
  experimentalEmotionSummary?: ExperimentalEmotionSummary | null;
  experimentalSignalStatus?: string | null;
  experimentalMediaType?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Recommendation = {
  title: string;
  description: string;
};

export type EmployeeDashboard = {
  latestEntry: CheckInEntry | null;
  recentEntries: CheckInEntry[];
  stats: {
    totalCheckIns: number;
    averageWellbeingScore: number;
    latestBurnoutRisk: string;
  };
  charts: {
    wellbeingSeries: {
      date: string;
      value: number;
    }[];
    stressSeries: {
      date: string;
      value: number;
    }[];
    moodDistribution: {
      label: string;
      count: number;
    }[];
  };
  recommendations: Recommendation[];
  reminder: {
    status: string;
    message: string;
  };
};

export type AdminOverview = {
  summary: {
    totalEmployees: number;
    totalCheckIns: number;
    averageWellbeingScore: number;
    highRiskEmployees: number;
  };
  charts: {
    stressTrend: {
      date: string;
      averageStress: number;
      averageWellbeing: number;
      submissions: number;
    }[];
    moodDistribution: Record<string, number>;
    burnoutRiskDistribution: Record<string, number>;
  };
  highRiskEmployees: {
    id: string;
    fullName: string;
    email: string;
    department: string | null;
    wellbeingScore: number;
    burnoutRisk: string;
    createdAt: string | null;
  }[];
  recentCheckIns: {
    id: string;
    createdAt: string;
    fullName: string;
    department: string | null;
    wellbeingScore: number;
    burnoutRisk: string;
  }[];
  alerts: Notification[];
};

export type AdminEmployee = {
  id: string;
  fullName: string;
  email: string;
  department: string | null;
  status: string;
  totalCheckIns: number;
  latestWellbeingScore: number | null;
  latestBurnoutRisk: string;
  latestCheckInAt: string | null;
};

export type PaginatedAdminEmployees = {
  employees: AdminEmployee[];
  pagination: PaginationMeta;
};

export type EmployeeProfile = {
  employee: {
    id: string;
    fullName: string;
    email: string;
    department: string | null;
    status: string;
    createdAt: string;
  };
  history: {
    entries: CheckInEntry[];
    pagination: PaginationMeta;
  };
};

export type AuditLog = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actor: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  timestamp: string;
};

export type PaginatedAuditLogs = {
  logs: AuditLog[];
  pagination: PaginationMeta;
};

export type PaginatedHistory = {
  entries: CheckInEntry[];
  pagination: PaginationMeta;
};

export type CreateEmployeeInput = {
  fullName: string;
  email: string;
  password: string;
  department?: string;
};

export type UpdateEmployeeInput = {
  fullName: string;
  department?: string;
};

export type ResetEmployeePasswordInput = {
  password: string;
};
