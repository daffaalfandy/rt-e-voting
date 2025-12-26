
export interface Candidate {
  id: string;
  name: string;
  description: string;
  photo?: string;
}

export interface Vote {
  id: string;
  candidateId: string;
  timestamp: string;
  clientId?: string;
}

export interface ElectionResult {
  candidateId: string;
  candidateName: string;
  voteCount: number;
  percentage: number;
}

export enum AppMode {
  VOTING = 'VOTING',
  LOCKED = 'LOCKED',
  ADMIN = 'ADMIN'
}

export type ElectionStatus = 'VOTING' | 'COMPLETED';
