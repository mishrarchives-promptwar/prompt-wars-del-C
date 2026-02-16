
import React, { useEffect, useState, useRef, useMemo } from 'react';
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

  // Decoupled trigger state using memo to ensure we only update when relevant game data changes
  const memoizedState = useMemo(() => ({
    score: gameState.score,
    rows: gameState.rows,
    level: gameState.level,
    gameOver: gameState.gameOver
  }), [gameState.score, gameState.rows, gameState.level, gameState.gameOver]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const fetchComment = async () => {
      setLoading(true);
      const msg = await getDirectorComment(memoizedState);
      setComment(msg);
      setLoading(false);
    };
    
    fetchComment();
  }, [memoizedState]);

  return (
    <div 
      className="bg-slate-900/80 border-l-4 border-emerald-500 p-6 rounded-r-2xl shadow-xl w-full backdrop-blur-sm"
      role="complementary"
      aria-labelledby="director-label"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-900 text-xs">DIR</div>
        <h3 id="director-label" className="font-bold text-emerald-400 uppercase tracking-widest text-xs">Director's Feedback</h3>
      </div>
      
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
