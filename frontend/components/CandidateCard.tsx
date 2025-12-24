
import React from 'react';
import { Candidate } from '../types';

interface CandidateCardProps {
  candidate: Candidate;
  onSelect: (candidate: Candidate) => void;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({ candidate, onSelect }) => {
  return (
    <div 
      className="group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 border-2 border-transparent hover:border-blue-500 cursor-pointer flex flex-col h-full"
      onClick={() => onSelect(candidate)}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <img 
          src={candidate.photoUrl} 
          alt={candidate.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-4 left-4 w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold shadow-lg">
          {candidate.number}
        </div>
      </div>
      
      <div className="p-6 flex flex-col flex-grow bg-white">
        <h3 className="text-2xl font-bold text-slate-800 mb-2 truncate">
          {candidate.name}
        </h3>
        <p className="text-slate-600 text-sm line-clamp-3 mb-4">
          {candidate.vision}
        </p>
        
        <button className="mt-auto w-full py-3 bg-slate-100 text-blue-600 font-bold rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors duration-200">
          PILIH CALON NO. {candidate.number}
        </button>
      </div>
    </div>
  );
};
