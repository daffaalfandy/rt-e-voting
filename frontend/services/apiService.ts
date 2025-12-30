/**
 * API Service
 * Handles all HTTP communication with the backend voting API
 */

import { Candidate } from '../types';

// Use relative path in production (proxied by nginx), or environment variable if provided
const API_BASE_URL = (import.meta.env.VITE_API_URL as string) || (import.meta.env.PROD ? '/api' : 'http://localhost:3001');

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

export interface ResultsResponse {
  results: Array<{
    candidateId: string;
    candidateName: string;
    voteCount: number;
    percentage: number;
  }>;
  totalVotes: number;
  electionStatus: 'VOTING' | 'COMPLETED';
}

export interface ElectionStatusResponse {
  status: 'VOTING' | 'COMPLETED';
}

export interface ElectionCompleteResponse {
  message: string;
  status: 'COMPLETED';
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
   * Generate reset token (Step 1 of 2-step reset)
   * Returns a temporary token that must be confirmed within 30 seconds
   * @throws {Error} If token generation fails
   */
  async generateResetToken(password: string): Promise<{ token: string; expiresAt: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/election/reset/token`, {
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
          error.message || `HTTP ${response.status}: Failed to generate reset token`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error generating reset token:', error);
      throw error;
    }
  }

  /**
   * Confirm and execute election reset (Step 2 of 2-step reset)
   * Must provide valid token from generateResetToken within 30 seconds
   * WARNING: This permanently deletes all vote data
   * @param token - Reset token from Step 1
   * @throws {Error} If confirmation fails or token is invalid/expired
   */
  async confirmReset(token: string): Promise<ElectionResetResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/election/reset/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to confirm reset`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error confirming reset:', error);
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
   * Get election results with vote aggregation
   * Results are available regardless of election status, but UI controls visibility
   * @returns Aggregated results, vote counts, and election status
   */
  async getResults(): Promise<ResultsResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/results`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to fetch results`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error fetching results:', error);
      throw error;
    }
  }

  /**
   * Get current election status (VOTING or COMPLETED)
   * @returns Election status
   */
  async getElectionStatus(): Promise<ElectionStatusResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/election/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (!response.ok) {
        const error = json.error || {};
        throw new Error(
          error.message || `HTTP ${response.status}: Failed to fetch election status`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error fetching election status:', error);
      throw error;
    }
  }

  /**
   * Mark election as COMPLETED
   * Results will be visible after this is called
   * @param password - Admin password
   * @throws {Error} If completion fails or unauthorized
   */
  async completeElection(password: string): Promise<ElectionCompleteResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/election/complete`, {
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
          error.message || `HTTP ${response.status}: Failed to complete election`
        );
      }

      return json.data;
    } catch (error) {
      console.error('Error completing election:', error);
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
