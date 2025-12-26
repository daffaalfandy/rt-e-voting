/**
 * API Service
 * Handles all HTTP communication with the backend voting API
 */

import { Candidate } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string) || 'http://localhost:3001';

export interface VoteCastRequest {
  candidateId: string;
  clientId?: string;
  idempotencyKey?: string;
}

export interface VoteCastResponse {
  message: string;
  voteId: string;
  timestamp: string;
  isDuplicate: boolean;
  isLocked: boolean;
}

export interface CandidatesResponse {
  candidates: Array<{
    candidateId: string;
    candidateName: string;
    voteCount: number;
    percentage: number;
  }>;
  totalVotes: number;
}

export interface ApiErrorResponse {
  success: boolean;
  error?: {
    code: string;
    message: string;
    timestamp: string;
  };
}

export interface SessionUnlockResponse {
  message: string;
  isLocked: boolean;
}

export interface ElectionResetResponse {
  message: string;
  votesCleared: boolean;
  isLocked: boolean;
}

class ApiService {
  /**
   * Get all candidates with current vote counts
   */
  async getCandidates(): Promise<CandidatesResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/candidates`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch candidates`);
      }

      const json = await response.json();
      return json.data;
    } catch (error) {
      console.error('Error fetching candidates:', error);
      throw error;
    }
  }

  /**
   * Cast a vote for a candidate
   * Implements idempotency for safety against duplicate submissions
   * 
   * @param candidateId - ID of the candidate to vote for
   * @param clientId - Optional client identifier for tracking
   * @param idempotencyKey - Optional unique key to prevent duplicate processing
   * @throws {Error} If vote submission fails
   */
  async castVote(
    candidateId: string,
    clientId?: string,
    idempotencyKey?: string
  ): Promise<VoteCastResponse> {
    try {
      const payload: VoteCastRequest = {
        candidateId,
        clientId,
        idempotencyKey,
      };

      const response = await fetch(`${API_BASE_URL}/api/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to cast vote`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error casting vote:', error);
      throw error;
    }
  }

  /**
   * Unlock session to allow next voter
   * @param password - Admin password
   * @throws {Error} If unlock fails or unauthorized
   */
  async unlockSession(password: string): Promise<SessionUnlockResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/session/unlock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to unlock session`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error unlocking session:', error);
      throw error;
    }
  }

  /**
   * Reset election - delete all votes and unlock session
   * WARNING: This is destructive and cannot be undone
   * @param password - Admin password
   * @throws {Error} If reset fails or unauthorized
   */
  async resetElection(password: string): Promise<ElectionResetResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/election/reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to reset election`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error resetting election:', error);
      throw error;
    }
  }

  /**
   * Get current session lock status
   * @returns true if session is locked, false if unlocked
   */
  async getSessionStatus(): Promise<{ isLocked: boolean }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/session/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to fetch session status`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error fetching session status:', error);
      throw error;
    }
  }

  /**
   * Check API health
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`, {
        method: 'GET',
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

export default new ApiService();
