
import React, { useState } from 'react';
import { Candidate } from '../types';
import { Button } from './ui/Button';

interface ConfirmationModalProps {
  candidate: Candidate;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ 
  candidate, 
  onConfirm, 
  onCancel,
  isSubmitting = false
}) => {
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    try {
      setError(null);
      await onConfirm();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses suara';
      setError(message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 text-center">
          <div className="mb-6">
            <div className="w-32 h-32 rounded-full mx-auto ring-4 ring-blue-500 p-1 shadow-lg bg-slate-100 flex items-center justify-center">
              <div className="text-5xl font-bold text-slate-300">
                {candidate.id.replace('cand_', '')}
              </div>
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Konfirmasi Pilihan Anda</h2>
          <p className="text-slate-500 mb-6">
            Anda memilih:
            <br />
            <span className="font-bold text-slate-800">{candidate.name}</span>
            <br />
            <span className="text-sm text-slate-600">{candidate.description}</span>
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <Button 
              fullWidth 
              onClick={handleConfirm} 
              disabled={isSubmitting}
              className="py-4 text-xl"
            >
              {isSubmitting ? 'Memproses...' : 'IYA, SAYA PILIH INI'}
            </Button>
            <Button 
              fullWidth 
              variant="ghost" 
              onClick={onCancel}
              disabled={isSubmitting}
              className="text-slate-400"
            >
              Kembali
            </Button>
          </div>
        </div>
        
        <div className="bg-blue-50 p-4 text-center">
          <p className="text-xs text-blue-600 font-medium">
            Pastikan pilihan Anda benar. Sesi akan otomatis terkunci setelah memilih.
          </p>
        </div>
      </div>
    </div>
  );
};
