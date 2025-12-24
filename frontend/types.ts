
export interface Candidate {
  id: number;
  name: string;
  number: number;
  vision: string;
  photoUrl: string;
}

export interface Vote {
  id: string;
  candidateId: number;
  timestamp: string;
}

export interface ElectionResult {
  candidateId: number;
  count: number;
  percentage: number;
}

export enum AppMode {
  VOTING = 'VOTING',
  LOCKED = 'LOCKED',
  ADMIN = 'ADMIN'
}
