
import React, { useState } from 'react';
import { Candidate } from '../types';

interface CandidateCardProps {
  candidate: Candidate;
  onSelect: (candidate: Candidate) => void;
  isSelected?: boolean;
  isLoading?: boolean;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({ 
  candidate, 
  onSelect, 
  isSelected = false,
  isLoading = false 
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleImageError = () => {
    setImageError(true);
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  // Extract only the Visi from the description
  const extractVisi = (description: string): string => {
    const visiMatch = description.match(/visi:\s*(.+?)(?:\n\n|misi:|$)/i);
    if (visiMatch) {
      return visiMatch[1].trim();
    }
    return description;
  };

  return (
    <div 
      className={`group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 border-2 ${
        isSelected ? 'border-green-500' : 'border-transparent hover:border-blue-500'
      } cursor-pointer flex flex-col h-full ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}
      onClick={() => !isLoading && onSelect(candidate)}
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {candidate.photo && !imageError ? (
          <img
            src={candidate.photo}
            alt={candidate.name}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onError={handleImageError}
            onLoad={handleImageLoad}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl font-bold text-slate-300 mb-2">
                {candidate.id.replace('cand_', '')}
              </div>
              <p className="text-slate-400 text-sm">Calon</p>
            </div>
          </div>
        )}
      </div>
      
      <div className="p-6 flex flex-col flex-grow bg-white">
        <h3 className="text-xl font-bold text-slate-800 mb-2 truncate">
          {candidate.name}
        </h3>
        <p className="text-slate-600 text-sm line-clamp-4 whitespace-pre-line">
          {extractVisi(candidate.description)}
        </p>
        
        <button 
          className={`mt-auto w-full py-3 font-bold rounded-xl transition-colors duration-200 ${
            isSelected 
              ? 'bg-green-600 text-white' 
              : 'bg-slate-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'
          }`}
          disabled={isLoading}
        >
          {isLoading ? 'Memproses...' : isSelected ? '✓ DIPILIH' : 'PILIH'}
        </button>
      </div>
    </div>
  );
};
