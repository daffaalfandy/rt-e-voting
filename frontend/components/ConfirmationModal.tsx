
import React from 'react';
import { Candidate } from '../types';
import { Button } from './ui/Button';

interface ConfirmationModalProps {
  candidate: Candidate;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ candidate, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 text-center">
          <div className="mb-6">
            <img 
              src={candidate.photoUrl} 
              alt={candidate.name}
              className="w-32 h-32 rounded-full object-cover mx-auto ring-4 ring-blue-500 p-1 shadow-lg"
            />
          </div>
          
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Konfirmasi Pilihan Anda</h2>
          <p className="text-slate-500 mb-6">
            Anda memilih Calon Nomor <span className="font-bold text-blue-600">{candidate.number}</span>: 
            <br />
            <span className="font-bold text-slate-800">{candidate.name}</span>
          </p>

          <div className="space-y-3">
            <Button fullWidth onClick={onConfirm} className="py-4 text-xl">
              IYA, SAYA PILIH INI
            </Button>
            <Button fullWidth variant="ghost" onClick={onCancel} className="text-slate-400">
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
