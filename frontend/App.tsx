
import React, { useState, useEffect, useCallback } from 'react';
import { AppMode, Candidate } from './types';
import { CANDIDATES } from './constants';
import { ElectionService } from './services/electionService';
import { CandidateCard } from './components/CandidateCard';
import { ConfirmationModal } from './components/ConfirmationModal';
import { AdminDashboard } from './components/AdminDashboard';
import { Button } from './components/ui/Button';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.VOTING);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize app state and sync with backend
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Sync session status with backend
        const isLocked = await ElectionService.getSyncedSessionStatus();
        setMode(isLocked ? AppMode.LOCKED : AppMode.VOTING);
      } catch (error) {
        console.error('Failed to sync session status:', error);
        // Fallback to local state if backend unavailable
        if (ElectionService.isLocked()) {
          setMode(AppMode.LOCKED);
        } else {
          setMode(AppMode.VOTING);
        }
      }
    };

    initializeApp();
  }, []);

  /**
   * Handle vote submission with async API call
   */
  const handleVote = useCallback(async (candidate: Candidate) => {
    try {
      setIsSubmitting(true);
      setError(null);
      
      // Submit vote to backend
      await ElectionService.castVote(candidate.id);
      
      // Clear selection and lock session
      setSelectedCandidate(null);
      setMode(AppMode.LOCKED);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses suara';
      setError(message);
      console.error('Vote submission failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const handleUnlock = useCallback(async (password: string) => {
    try {
      setError(null);
      await ElectionService.unlockSession(password);
      setMode(AppMode.VOTING);
      setIsAdminOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal unlock sesi';
      setError(message);
      console.error('Unlock failed:', err);
    }
  }, []);

  const handleReset = useCallback(async (password: string) => {
    try {
      setError(null);
      await ElectionService.resetElection(password);
      setMode(AppMode.VOTING);
      setIsAdminOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal reset pemilihan';
      setError(message);
      console.error('Reset failed:', err);
    }
  }, []);

  // Admin Overlay Toggle
  const toggleAdmin = () => {
    const password = prompt("Masukkan Password Admin:");
    if (password === 'admin123') {
      setIsAdminOpen(true);
    } else if (password !== null) {
      alert("Password Salah!");
    }
  };

  if (isAdminOpen) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4">
        <div className="mb-8 max-w-6xl mx-auto flex justify-end">
          <Button variant="ghost" onClick={() => setIsAdminOpen(false)}>
            Keluar Mode Admin
          </Button>
        </div>
        <AdminDashboard onUnlock={handleUnlock} onReset={handleReset} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 py-6 px-4 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">E-VOTING RT-04</h1>
              <p className="text-xs text-slate-500 font-medium tracking-wider uppercase">Pemilihan Ketua RT04 Bintaran Jambidan - Periode 2026-2031</p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">16 Januari 2026</p>
            <p className="text-xs text-slate-400">TPS 01 - Balai Warga</p>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow container mx-auto px-4 py-8 flex flex-col items-center justify-center">
        {mode === AppMode.LOCKED ? (
          <div className="max-w-2xl w-full text-center space-y-8 py-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="relative inline-block">
              <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-green-500 animate-bounce">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <h2 className="text-5xl font-black text-slate-900 tracking-tight">TERIMA KASIH!</h2>
            <p className="text-2xl text-slate-600 font-medium leading-relaxed">
              Suara Anda telah berhasil direkam dalam sistem. 
              <br />
              <span className="text-blue-600">Partisipasi Anda sangat berarti bagi kemajuan RT kita.</span>
            </p>
            <div className="pt-8 p-6 bg-slate-100 rounded-3xl border border-slate-200 inline-block">
              <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mb-2">Status Sesi</p>
              <div className="flex items-center gap-2 justify-center text-red-600 font-bold">
                <span className="flex h-3 w-3 rounded-full bg-red-600"></span>
                LAYAR TERKUNCI
              </div>
              <p className="text-xs text-slate-400 mt-2">Silakan lapor ke panitia untuk mereset bilik suara bagi warga berikutnya.</p>
            </div>
            
            {/* Quick Unlock Button for Admin */}
            <div className="pt-8">
              <Button 
                variant="secondary" 
                onClick={async () => {
                  const password = prompt("Masukkan password admin untuk unlock sesi:");
                  if (!password) return;
                  try {
                    setError(null);
                    await handleUnlock(password);
                  } catch (err) {
                    const message = err instanceof Error ? err.message : 'Gagal unlock sesi';
                    setError(message);
                  }
                }}
                disabled={isSubmitting}
                className="px-8 py-3"
              >
                🔓 Unlock Sesi Berikutnya
              </Button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-7xl mx-auto animate-in fade-in duration-500">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-black text-slate-900 mb-4">Silakan Pilih Calon Ketua RT Anda</h2>
              <p className="text-lg text-slate-500 max-w-2xl mx-auto">Ketuk pada calon di bawah ini untuk memilih dan memberikan suara Anda.</p>
            </div>
            
            {error && (
              <div className="max-w-2xl mx-auto mb-8 bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {CANDIDATES.map((candidate) => (
                <CandidateCard 
                  key={candidate.id} 
                  candidate={candidate} 
                  onSelect={() => setSelectedCandidate(candidate)}
                  isSelected={selectedCandidate?.id === candidate.id}
                  isLoading={isSubmitting && selectedCandidate?.id === candidate.id}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Hidden Admin Trigger (Bottom Right) */}
      <footer className="p-4 flex justify-between items-center opacity-30 hover:opacity-100 transition-opacity">
        <p className="text-xs text-slate-400">Powered by RT-Digital Solutions &copy; 2024</p>
        <button 
          onClick={toggleAdmin}
          className="p-2 text-slate-300 hover:text-blue-600 transition-colors"
          title="Panel Admin"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </button>
      </footer>

      {/* Confirmation Modal Overlay */}
      {selectedCandidate && (
        <ConfirmationModal 
          candidate={selectedCandidate}
          onConfirm={() => handleVote(selectedCandidate)}
          onCancel={() => setSelectedCandidate(null)}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
};

export default App;
