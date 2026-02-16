
import React, { useEffect, useState, useRef } from 'react';
import { getDirectorComment } from '../services/geminiService';
import { GameState } from '../types';

interface DirectorBoxProps {
  gameState: GameState;
  trigger: any;
}

const DirectorBox: React.FC<DirectorBoxProps> = ({ gameState, trigger }) => {
  const [comment, setComment] = useState("Alright, let's see if you've got any talent...");
  const [loading, setLoading] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Avoid double-call on mounting if possible
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const fetchComment = async () => {
      setLoading(true);
      const msg = await getDirectorComment(gameState);
      setComment(msg);
      setLoading(false);
    };
    
    fetchComment();
  }, [trigger, gameState.gameOver]);

  return (
    <div 
      className="bg-slate-900/80 border-l-4 border-emerald-500 p-6 rounded-r-2xl shadow-xl w-full backdrop-blur-sm"
      role="complementary"
      aria-labelledby="director-label"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-900 text-xs shadow-lg shadow-emerald-500/20">DIR</div>
        <h3 id="director-label" className="font-bold text-emerald-400 uppercase tracking-widest text-xs">Director's Feedback</h3>
      </div>
      
      {/* aria-live region for screen readers to announce sassy director comments */}
      <div 
        aria-live="polite" 
        className={`text-slate-200 italic leading-relaxed text-sm transition-opacity duration-300 ${loading ? 'opacity-40' : 'opacity-100'}`}
      >
        "{comment}"
      </div>
      
      {loading && (
        <div className="mt-4 flex gap-1.5" aria-hidden="true">
          <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      )}
    </div>
  );
};

export default DirectorBox;
