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
