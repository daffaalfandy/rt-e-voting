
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
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleConfirm = async () => {
    try {
      setError(null);
      await onConfirm();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses suara';
      setError(message);
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  const renderDescription = (description: string) => {
    const lines = description.split('\n\n');
    return lines.map((section, idx) => {
      const trimmedSection = section.trim();
      if (trimmedSection.toLowerCase().startsWith('visi:')) {
        return (
          <div key={idx} className="mb-4">
            <h4 className="font-bold text-slate-800 text-sm mb-2">✓ Visi</h4>
            <p className="text-slate-700 text-sm leading-relaxed">
              {trimmedSection.replace(/^visi:\s*/i, '')}
            </p>
          </div>
        );
      }
      if (trimmedSection.toLowerCase().startsWith('misi:') || trimmedSection.match(/^\d\./)) {
        const missionText = trimmedSection.replace(/^misi:\s*/i, '');
        return (
          <div key={idx} className="mb-3">
            <h4 className="font-bold text-slate-800 text-sm mb-2">✓ Misi</h4>
            <ul className="text-slate-700 text-sm space-y-1">
              {missionText.split('\n').map((item, itemIdx) => {
                const cleanItem = item.trim();
                if (cleanItem) {
                  return (
                    <li key={itemIdx} className="leading-relaxed">
                      {cleanItem.replace(/^\d\.\s*/, '')}
                    </li>
                  );
                }
              })}
            </ul>
          </div>
        );
      }
      if (trimmedSection) {
        return (
          <p key={idx} className="text-slate-700 text-sm leading-relaxed mb-3">
            {trimmedSection}
          </p>
        );
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 max-h-[90vh] overflow-y-auto">
        <div className="p-8">
          {/* Candidate Photo and Basic Info */}
          <div className="mb-8">
            <div className="mb-6">
              <div className="w-full h-80 rounded-2xl mx-auto overflow-hidden shadow-lg bg-slate-100 flex items-center justify-center">
                {candidate.photo && !imageError ? (
                  <img
                    src={candidate.photo}
                    alt={candidate.name}
                    className={`w-full h-full object-cover object-top transition-opacity duration-300 ${
                      imageLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    onError={handleImageError}
                    onLoad={handleImageLoad}
                  />
                ) : (
                  <div className="text-center">
                    <div className="text-6xl font-bold text-slate-300 mb-2">
                      {candidate.id.replace('cand_', '')}
                    </div>
                    <p className="text-slate-400">Calon</p>
                  </div>
                )}
              </div>
            </div>

            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800 mb-1">
                {candidate.name}
              </h2>
              <p className="text-slate-500 text-sm">Konfirmasi pilihan Anda</p>
            </div>
          </div>

          {/* Vision and Mission */}
          <div className="bg-gradient-to-br from-blue-50 to-slate-50 rounded-2xl p-6 mb-6 border border-blue-100">
            {renderDescription(candidate.description)}
          </div>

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
        
        <div className="bg-blue-50 p-4 text-center border-t border-blue-100">
          <p className="text-xs text-blue-600 font-medium">
            Pastikan pilihan Anda benar. Sesi akan otomatis terkunci setelah memilih.
          </p>
        </div>
      </div>
    </div>
  );
};
