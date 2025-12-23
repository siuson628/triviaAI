
import React from 'react';
import { Personality } from '../types';

interface PersonalitySelectorProps {
  personalities: Personality[];
  onSelect: (p: Personality, mode: 'voice' | 'text') => void;
}

const PersonalitySelector: React.FC<PersonalitySelectorProps> = ({ personalities, onSelect }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {personalities.map((p) => (
        <div 
          key={p.id}
          className={`group relative p-6 rounded-2xl border border-slate-800 bg-slate-900 transition-all hover:border-slate-500 hover:shadow-2xl hover:scale-[1.02] flex flex-col justify-between overflow-hidden`}
        >
          {/* Personality Card Content */}
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-3">
              <span className="text-4xl">{p.icon}</span>
              <h3 className="text-xl font-bold">{p.name}</h3>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              {p.description}
            </p>
          </div>

          <div className="flex gap-2 relative z-10 mt-auto">
            <button
              onClick={() => onSelect(p, 'text')}
              className="flex-1 py-3 px-4 bg-slate-800 rounded-xl font-semibold text-xs uppercase tracking-widest hover:bg-slate-700 transition-colors"
            >
              Play Text
            </button>
            <button
              onClick={() => onSelect(p, 'voice')}
              className={`flex-1 py-3 px-4 ${p.color} rounded-xl font-semibold text-xs uppercase tracking-widest hover:brightness-110 transition-all shadow-lg flex items-center justify-center gap-2`}
            >
              <span>🎙️ Live Audio</span>
            </button>
          </div>

          {/* Background Highlight */}
          <div className={`absolute -right-12 -bottom-12 w-48 h-48 ${p.color} opacity-[0.05] rounded-full blur-3xl group-hover:opacity-20 transition-opacity`}></div>
        </div>
      ))}
    </div>
  );
};

export default PersonalitySelector;
