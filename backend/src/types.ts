// Core domain types

export interface Candidate {
  id: string;
  name: string;
  description: string;
}

export interface Vote {
  id: string;
  candidateId: string;
  timestamp: string; // ISO 8601
  clientId?: string; // For client tracking, not authentication
}

export interface ElectionResult {
  candidateId: string;
  candidateName: string;
  voteCount: number;
  percentage: number;
}

export interface SessionState {
  isLocked: boolean;
  lastUnlockTime?: string; // ISO 8601
}

export interface ElectionStatus {
  status: "VOTING" | "COMPLETED"; // VOTING = election in progress, COMPLETED = all voting done
  timestamp: string; // ISO 8601, when status was set
}

export interface ResultsResponse {
  results: ElectionResult[];
  totalVotes: number;
  electionStatus: "VOTING" | "COMPLETED";
}

export interface ResetLog {
  id: string;
  token?: string;
  votesCleared: number;
  sessionLockedBefore: boolean;
  completedAt: string; // ISO 8601
}

export interface ResetTokenResponse {
  token: string;
  expiresAt: string; // ISO 8601
}

// API Response Envelope
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    timestamp: string;
  };
  metadata: {
    timestamp: string;
    version: string;
  };
}

// Error codes
export enum ErrorCode {
  VALIDATION_ERROR = "VALIDATION_ERROR",
  NOT_FOUND = "NOT_FOUND",
  CONFLICT = "CONFLICT",
  INTERNAL_ERROR = "INTERNAL_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  VOTE_DUPLICATE = "VOTE_DUPLICATE",
  SESSION_LOCKED = "SESSION_LOCKED",
}
