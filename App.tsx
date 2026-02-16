
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGameLogic } from './hooks/useGameLogic';
import { driveService } from './services/googleDrive';
import { useAuth } from './context/AuthContext';
import { GameStats } from './types';
import Board from './components/Board';
import DirectorBox from './components/DirectorBox';
import { AccessibilityProvider, useAccessibility } from './components/AccessibilityProvider';

const BricksGame: React.FC = () => {
  const { announce } = useAccessibility();
  const gameContainerRef = useRef<HTMLDivElement>(null);
  
  // --- AUTH & USER CONTEXT ---
  const { 
    token, 
    user, 
    login, 
    requestDriveAccess, 
    error: authError, 
    isLoading: authLoading, 
    needsDrivePermission 
  } = useAuth();

  // --- GAME LOGIC HOOK ---
  const { 
    stage, 
    gameState, 
    startGame, 
    movePlayer, 
    rotatePlayer, 
    hardDrop, 
    dropTime 
  } = useGameLogic();

  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('bricks_local_stats');
    return saved ? JSON.parse(saved) : { lastScore: 0, highScore: 0, totalLines: 0, gamesPlayed: 0 };
  });
  const [statsFileId, setStatsFileId] = useState<string | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    if (token) {
      driveService.findStatsFile(token).then(fileId => {
        setStatsFileId(fileId);
        if (fileId) {
          driveService.downloadStats(token, fileId).then(cloudStats => {
            if (cloudStats) setStats(cloudStats);
          });
        }
      });
    }
  }, [token]);

  useEffect(() => {
    if (gameState.gameOver) {
      const saveStats = async () => {
        const newStats = {
          lastScore: gameState.score,
          highScore: Math.max(stats.highScore, gameState.score),
          totalLines: stats.totalLines + gameState.rows,
          gamesPlayed: stats.gamesPlayed + 1,
        };
        setStats(newStats);
        localStorage.setItem('bricks_local_stats', JSON.stringify(newStats));
        if (token) await driveService.uploadStats(token, newStats, statsFileId);
        announce(`Game Over! Final score ${gameState.score}.`, 'assertive');
      };
      saveStats();
    }
  }, [gameState.gameOver, gameState.score, gameState.rows, token, statsFileId, announce]);

  // --- DEFENSIVE KEYBOARD HANDLING ---
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (gameState.gameOver) return;
    
    // Action Map - Note: ArrowDown removed as per mandates
    const actions: Record<string, () => void> = {
      'ArrowLeft': () => movePlayer(-1),
      'ArrowRight': () => movePlayer(1),
      'ArrowUp': () => rotatePlayer(1),
      ' ': () => hardDrop()
    };

    if (actions[e.key]) {
      e.preventDefault(); // Defensive: Stop browser scroll
      actions[e.key]();
    }
  };

  const onStart = () => {
    startGame();
    announce("Game started. Level 1.");
    gameContainerRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="p-6 border-b border-slate-900 flex justify-between items-center bg-slate-950/50 backdrop-blur-md sticky top-0 z-40">
        <h1 className="text-2xl font-black italic tracking-tighter">AI BRICKS <span className="text-emerald-500 font-normal not-italic text-sm ml-2 opacity-60">DIRECTOR'S CUT</span></h1>
        
        <nav aria-label="User menu" className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold leading-none">{user.name}</p>
                <p className={`text-[10px] font-bold ${token ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {token ? 'Cloud Connected' : 'Local Mode'}
                </p>
              </div>
              <img src={user.picture} alt="" className={`w-8 h-8 rounded-full ring-2 ${token ? 'ring-emerald-500' : 'ring-amber-500'}`} />
            </div>
          ) : (
            <button onClick={login} disabled={authLoading} className="px-4 py-2 bg-white text-slate-950 text-xs font-bold rounded-lg hover:bg-slate-200 transition-all disabled:opacity-50">
              {authLoading ? 'INITIALIZING...' : 'SIGN IN'}
            </button>
          )}
        </nav>
      </header>

      <main className="flex-1 flex flex-col md:flex-row p-6 gap-8 max-w-7xl mx-auto w-full items-start">
        <section className="w-full md:w-64 space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl relative overflow-hidden">
            <div className="space-y-6">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">High Score</p>
                <p className="text-2xl font-mono text-emerald-400">{stats.highScore}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Score</p>
                  <p className="text-xl font-mono text-slate-200">{gameState.score}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Level</p>
                  <p className="text-xl font-mono text-slate-200">{gameState.level}</p>
                </div>
              </div>
            </div>
            
            {needsDrivePermission && !token && (
              <button onClick={requestDriveAccess} disabled={authLoading} className="mt-6 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black rounded-lg transition-colors uppercase disabled:opacity-50">
                {authLoading ? 'Authorizing...' : 'Sync to Cloud'}
              </button>
            )}
          </div>
        </section>

        <section className="flex-1 flex justify-center perspective-[1000px]">
          <div 
            ref={gameContainerRef}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            className="relative outline-none focus:ring-4 focus:ring-emerald-500/20 rounded-lg"
          >
            <Board stage={stage} />
            {(!dropTime || gameState.gameOver) && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg text-center">
                <div className="p-8">
                  {gameState.gameOver ? (
                    <div className="mb-6">
                      <h3 className="text-4xl font-black text-white mb-1">CUT!</h3>
                      <p className="text-slate-400 text-sm italic">That was... something.</p>
                    </div>
                  ) : (
                    <h3 className="text-2xl font-black text-white mb-6 uppercase tracking-tighter">Ready for Action?</h3>
                  )}
                  <button onClick={onStart} className="px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-full shadow-lg transition-all hover:scale-105">
                    {gameState.gameOver ? 'RETAKE' : 'ACTION!'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="w-full md:w-72 space-y-6">
          <DirectorBox gameState={gameState} trigger={gameState.rows} />
          
          <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800 text-[10px] text-slate-500">
            <h3 className="font-bold text-slate-400 mb-2 uppercase tracking-widest">Keyboard Shortcuts</h3>
            <ul className="space-y-1">
              <li className="flex justify-between"><span>Left/Right</span><span>Move</span></li>
              <li className="flex justify-between"><span>Up</span><span>Rotate</span></li>
              <li className="flex justify-between"><span>Space</span><span>Hard Drop</span></li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
};

const App: React.FC = () => (
  <AccessibilityProvider>
    <BricksGame />
  </AccessibilityProvider>
);

export default App;
