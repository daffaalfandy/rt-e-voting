
import { Vote, ElectionResult, Candidate } from '../types';
import { STORAGE_KEYS, CANDIDATES } from '../constants';

export class ElectionService {
  static getVotes(): Vote[] {
    const data = localStorage.getItem(STORAGE_KEYS.VOTES);
    return data ? JSON.parse(data) : [];
  }

  static castVote(candidateId: number): void {
    const votes = this.getVotes();
    const newVote: Vote = {
      id: crypto.randomUUID(),
      candidateId,
      timestamp: new Date().toISOString()
    };
    votes.push(newVote);
    localStorage.setItem(STORAGE_KEYS.VOTES, JSON.stringify(votes));
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'true');
  }

  static getResults(): ElectionResult[] {
    const votes = this.getVotes();
    const totalVotes = votes.length;
    
    return CANDIDATES.map(candidate => {
      const count = votes.filter(v => v.candidateId === candidate.id).length;
      const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
      return {
        candidateId: candidate.id,
        count,
        percentage
      };
    });
  }

  static unlockSession(): void {
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
  }

  static isLocked(): boolean {
    return localStorage.getItem(STORAGE_KEYS.IS_LOCKED) === 'true';
  }

  static resetElection(): void {
    localStorage.removeItem(STORAGE_KEYS.VOTES);
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
  }
}
