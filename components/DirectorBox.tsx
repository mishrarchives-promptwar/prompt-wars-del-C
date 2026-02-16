
import React, { useEffect, useState } from 'react';
import { getDirectorComment } from '../services/geminiService';
import { GameState } from '../types';

interface DirectorBoxProps {
  gameState: GameState;
  trigger: any;
}

const DirectorBox: React.FC<DirectorBoxProps> = ({ gameState, trigger }) => {
  const [comment, setComment] = useState("Alright, let's see if you've got any talent...");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchComment = async () => {
      setLoading(true);
      const msg = await getDirectorComment(gameState);
      setComment(msg);
      setLoading(false);
    };
    
    // Fetch comment on initialization, game over, or specific triggers like line clears
    fetchComment();
  }, [trigger]);

  return (
    <div className="bg-slate-900/80 border-l-4 border-emerald-500 p-6 rounded-r-lg shadow-xl w-72 backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-slate-900">DIR</div>
        <h3 className="font-bold text-emerald-400 uppercase tracking-widest text-sm">Director's Box</h3>
      </div>
      <p className={`text-slate-200 italic leading-relaxed transition-opacity duration-300 ${loading ? 'opacity-50' : 'opacity-100'}`}>
        "{comment}"
      </p>
      {loading && (
        <div className="mt-4 flex gap-1">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      )}
    </div>
  );
};

export default DirectorBox;
