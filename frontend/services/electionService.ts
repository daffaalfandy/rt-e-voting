
import { Vote, ElectionResult, Candidate, ElectionStatus } from '../types';
import { STORAGE_KEYS, CANDIDATES } from '../constants';
import apiService from './apiService';

/**
 * Election Service
 * Manages voting state and communication with backend API
 * Maintains local cache for offline resilience
 */
export class ElectionService {
  /**
   * Get or create a persistent client ID for idempotency
   */
  static getOrCreateClientId(): string {
    let clientId = localStorage.getItem(STORAGE_KEYS.CLIENT_ID);
    if (!clientId) {
      clientId = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEYS.CLIENT_ID, clientId);
    }
    return clientId;
  }

  /**
   * Get cached votes from localStorage
   */
  static getVotes(): Vote[] {
    const data = localStorage.getItem(STORAGE_KEYS.VOTES);
    return data ? JSON.parse(data) : [];
  }

  /**
   * Cache votes locally
   */
  private static cacheVote(vote: Vote): void {
    const votes = this.getVotes();
    votes.push(vote);
    localStorage.setItem(STORAGE_KEYS.VOTES, JSON.stringify(votes));
  }

  /**
   * Cast a vote by submitting to backend
   * Uses idempotency key to prevent duplicate submissions
   * Caches result locally
   * 
   * @throws {Error} If vote submission fails
   */
  static async castVote(candidateId: string): Promise<Vote> {
    // Validate candidate exists
    const candidateExists = CANDIDATES.some((c) => c.id === candidateId);
    if (!candidateExists) {
      throw new Error(`Invalid candidate ID: ${candidateId}`);
    }

    // Create idempotency key (UUID for this vote attempt)
    const voteId = crypto.randomUUID();
    const clientId = this.getOrCreateClientId();
    const timestamp = new Date().toISOString();

    try {
      // Submit vote to backend
      const response = await apiService.castVote(
        candidateId,
        clientId,
        voteId
      );

      // Create vote record
      const vote: Vote = {
        id: response.voteId,
        candidateId,
        timestamp: response.timestamp,
        clientId,
      };

      // Cache locally
      this.cacheVote(vote);
      
      // Lock the session
      this.lockSession();

      return vote;
    } catch (error) {
      console.error('Failed to cast vote:', error);
      throw error;
    }
  }

  /**
   * Get election results from backend
   * Falls back to cached votes if offline
   */
  static async getResults(): Promise<ElectionResult[]> {
    try {
      const response = await apiService.getCandidates();
      return response.candidates;
    } catch (error) {
      console.warn('Failed to fetch results from backend, using cache:', error);
      // Fallback to local cache
      return this.getResultsFromCache();
    }
  }

  /**
   * Calculate results from cached votes
   */
  private static getResultsFromCache(): ElectionResult[] {
    const votes = this.getVotes();
    const totalVotes = votes.length;

    return CANDIDATES.map(candidate => {
      const count = votes.filter(v => v.candidateId === candidate.id).length;
      const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
      return {
        candidateId: candidate.id,
        candidateName: candidate.name,
        voteCount: count,
        percentage: Math.round(percentage * 100) / 100,
      };
    });
  }

  /**
   * Check session lock status from backend
   * Syncs with server to ensure consistency
   * Falls back to localStorage if offline
   */
  static async getSyncedSessionStatus(): Promise<boolean> {
    try {
      const status = await apiService.getSessionStatus();
      // Update local cache to match backend
      if (status.isLocked) {
        this.lockSession();
      } else {
        localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
      }
      return status.isLocked;
    } catch (error) {
      console.warn('Failed to fetch session status from backend, using local cache:', error);
      // Fallback to local state
      return this.isLocked();
    }
  }

  /**
   * Lock the session (prevent next vote until unlocked)
   */
  static lockSession(): void {
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'true');
  }

  /**
   * Check if session is locked
   */
  static isLocked(): boolean {
    return localStorage.getItem(STORAGE_KEYS.IS_LOCKED) === 'true';
  }

  /**
   * Unlock the session (allow next voter)
   * Calls backend API to update session state
   * Falls back to localStorage if offline
   */
  static async unlockSession(password?: string): Promise<void> {
    try {
      // Try to unlock via API first
      if (password) {
        await apiService.unlockSession(password);
      }
    } catch (error) {
      console.warn('Failed to unlock session via API, using local fallback:', error);
    }
    
    // Always update local state
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
  }

  /**
   * Reset the election (clear all votes and unlock)
   * Uses two-step reset process: generate token, then confirm
   * Calls backend API to delete all votes
   * WARNING: This is destructive
   */
  static async resetElection(password?: string): Promise<void> {
    try {
      // Step 1: Generate reset token
      const tokenResponse = await apiService.generateResetToken(password);
      
      // Step 2: Confirm and execute reset with the token
      await apiService.confirmReset(tokenResponse.token);
    } catch (error) {
      console.warn('Failed to reset election via API, using local fallback:', error);
    }
    
    // Always clear local state
    localStorage.removeItem(STORAGE_KEYS.VOTES);
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
  }

  /**
   * Get election status (VOTING or COMPLETED)
   * Syncs with backend to determine if results are visible
   */
  static async getElectionStatus(): Promise<ElectionStatus> {
    try {
      const response = await apiService.getElectionStatus();
      return response.status;
    } catch (error) {
      console.warn('Failed to fetch election status from backend:', error);
      // Default to VOTING if unable to fetch
      return 'VOTING';
    }
  }

  /**
   * Complete the election (mark as done, results become visible)
   * Called by admin when all voting is finished
   */
  static async completeElection(password: string): Promise<void> {
    try {
      await apiService.completeElection(password);
      localStorage.setItem(STORAGE_KEYS.ELECTION_STATUS, 'COMPLETED');
    } catch (error) {
      console.error('Failed to complete election:', error);
      throw error;
    }
  }
}
