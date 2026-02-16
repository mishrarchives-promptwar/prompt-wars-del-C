
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePlayer } from './hooks/usePlayer';
import { useStage, createEmptyStage } from './hooks/useStage';
import { driveService } from './services/googleDrive';
import { useGoogleAuth } from './hooks/useGoogleAuth';
import { GameStats } from './types';
import Board from './components/Board';
import DirectorBox from './components/DirectorBox';
import { AccessibilityProvider, useAccessibility } from './components/AccessibilityProvider';

const BricksGame: React.FC = () => {
  const { announce } = useAccessibility();
  const gameContainerRef = useRef<HTMLDivElement>(null);

  // --- AUTH & USER STATE ---
  const { 
    token, 
    user, 
    login, 
    requestDriveAccess, 
    error: authError, 
    isLoading: authLoading, 
    needsDrivePermission 
  } = useGoogleAuth();
  
  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('bricks_local_stats');
    return saved ? JSON.parse(saved) : { lastScore: 0, highScore: 0, totalLines: 0, gamesPlayed: 0 };
  });
  const [statsFileId, setStatsFileId] = useState<string | null>(null);

  // --- GAME STATE ---
  const [dropTime, setDropTime] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [rows, setRows] = useState(0);
  const [level, setLevel] = useState(1);
  const [directorTrigger, setDirectorTrigger] = useState(0);

  const { player, updatePlayerPos, resetPlayer, playerRotate, checkCollision } = usePlayer();
  const { stage, setStage, rowsCleared } = useStage(player, resetPlayer);

  // --- PERSISTENCE ---
  useEffect(() => {
    if (token) {
      driveService.findStatsFile(token).then(fileId => {
        setStatsFileId(fileId);
        if (fileId) {
          driveService.downloadStats(token, fileId).then(setStats).catch(console.error);
        }
      }).catch(console.error);
    }
  }, [token]);

  const saveStats = async (finalScore: number, finalRows: number) => {
    const newStats = {
      lastScore: finalScore,
      highScore: Math.max(stats.highScore, finalScore),
      totalLines: stats.totalLines + finalRows,
      gamesPlayed: stats.gamesPlayed + 1,
    };
    setStats(newStats);
    
    // Always save locally
    localStorage.setItem('bricks_local_stats', JSON.stringify(newStats));

    // Save to cloud if possible
    if (token) {
      try {
        await driveService.uploadStats(token, newStats, statsFileId);
      } catch (e) {
        console.error("Drive upload failed", e);
      }
    }
  };

  // --- GAME ACTIONS ---
  const startGame = () => {
    setStage(createEmptyStage());
    setDropTime(1000);
    resetPlayer();
    setScore(0);
    setRows(0);
    setLevel(1);
    setGameOver(false);
    announce("Game started. Level 1. Focus on the board.");
    gameContainerRef.current?.focus();
  };

  const drop = useCallback(() => {
    if (rows > level * 10) {
      setLevel(prev => prev + 1);
      setDropTime(1000 / (level + 1) + 200);
      announce(`Level up! You are now level ${level + 1}`);
    }

    if (!checkCollision(player, stage, { x: 0, y: 1 })) {
      updatePlayerPos({ x: 0, y: 1, collided: false });
    } else {
      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
        saveStats(score, rows);
        setDirectorTrigger(prev => prev + 1);
        announce(`Game Over! Final score ${score}.`, 'assertive');
      }
      updatePlayerPos({ x: 0, y: 0, collided: true });
    }
  }, [player, stage, rows, level, score, checkCollision, updatePlayerPos, announce, stats.highScore]);

  const move = (e: React.KeyboardEvent) => {
    if (gameOver) return;
    const actions: Record<number, () => void> = {
      37: () => !checkCollision(player, stage, { x: -1, y: 0 }) && updatePlayerPos({ x: -1, y: 0, collided: false }),
      39: () => !checkCollision(player, stage, { x: 1, y: 0 }) && updatePlayerPos({ x: 1, y: 0, collided: false }),
      40: () => drop(),
      38: () => playerRotate(stage, 1),
      32: () => {
        let h = 0;
        while (!checkCollision(player, stage, { x: 0, y: h + 1 })) h++;
        updatePlayerPos({ x: 0, y: h, collided: true });
      }
    };
    if (actions[e.keyCode]) {
      e.preventDefault();
      actions[e.keyCode]();
    }
  };

  useEffect(() => {
    if (rowsCleared > 0) {
      setScore(prev => prev + (rowsCleared * 100 * level));
      setRows(prev => prev + rowsCleared);
      setDirectorTrigger(prev => prev + 1);
      announce(`${rowsCleared} lines cleared!`);
    }
  }, [rowsCleared, level, announce]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (dropTime !== null && !gameOver) drop();
    }, dropTime || 100000);
    return () => clearInterval(interval);
  }, [dropTime, gameOver, drop]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:text-slate-900 focus:p-4 focus:rounded">
        Skip to main content
      </a>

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
            <button 
              onClick={login}
              disabled={authLoading}
              className="px-4 py-2 bg-white text-slate-950 text-xs font-bold rounded-lg hover:bg-slate-200 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <img src="https://www.google.com/favicon.ico" className="w-3 h-3" alt="" />
              {authLoading ? 'INITIALIZING...' : 'SIGN IN'}
            </button>
          )}
        </nav>
      </header>

      <main id="main-content" className="flex-1 flex flex-col md:flex-row p-6 gap-8 max-w-7xl mx-auto w-full items-start">
        
        <section aria-labelledby="stats-heading" className="w-full md:w-64 space-y-6">
          <h2 id="stats-heading" className="sr-only">Game Statistics</h2>
          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl relative overflow-hidden">
            {authError && (
              <div className="mb-4 p-2 bg-amber-500/10 border border-amber-500/30 rounded text-[10px] text-amber-400 font-mono">
                {authError}
              </div>
            )}
            
            <div className="space-y-6">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">High Score</p>
                <p className="text-2xl font-mono text-emerald-400">{stats.highScore}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Score</p>
                  <p className="text-xl font-mono text-slate-200">{score}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Level</p>
                  <p className="text-xl font-mono text-slate-200">{level}</p>
                </div>
              </div>
            </div>
            
            {needsDrivePermission && !token && (
              <button 
                onClick={requestDriveAccess}
                disabled={authLoading}
                className="mt-6 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black rounded-lg transition-colors uppercase disabled:opacity-50"
              >
                {authLoading ? 'Authorizing...' : 'Sync to Cloud'}
              </button>
            )}
            
            {!user && (
              <p className="mt-4 text-[9px] text-slate-500 leading-tight">
                * Cloud sync is currently disabled. Log in to save progress to Google Drive.
              </p>
            )}
          </div>
        </section>

        <section aria-label="Game Board" className="flex-1 flex justify-center perspective-[1000px]">
          <div 
            ref={gameContainerRef}
            onKeyDown={move}
            tabIndex={0}
            className="relative outline-none focus:ring-4 focus:ring-emerald-500/20 rounded-lg"
          >
            <Board stage={stage} />
            {(!dropTime || gameOver) && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg text-center">
                <div className="p-8">
                  {gameOver ? (
                    <div className="mb-6">
                      <h3 className="text-4xl font-black text-white mb-1">CUT!</h3>
                      <p className="text-slate-400 text-sm italic">That was... something.</p>
                    </div>
                  ) : (
                    <h3 className="text-2xl font-black text-white mb-6 uppercase tracking-tighter">Ready for Action?</h3>
                  )}
                  <button 
                    onClick={startGame}
                    className="px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-full shadow-lg shadow-emerald-500/20 transition-all hover:scale-105"
                  >
                    {gameOver ? 'RETAKE' : 'ACTION!'}
                  </button>
                  {!user && (
                    <button 
                      onClick={login}
                      className="block mt-6 mx-auto text-[10px] text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-widest border-b border-transparent hover:border-slate-300"
                    >
                      Or play as Guest
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="w-full md:w-72 space-y-6">
          <DirectorBox gameState={{ score, rows, level, gameOver }} trigger={directorTrigger} />
          
          <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800 text-[10px] text-slate-500">
            <h3 className="font-bold text-slate-400 mb-2 uppercase tracking-widest">Keyboard Shortcuts</h3>
            <ul className="space-y-1">
              <li className="flex justify-between"><span>Left/Right</span><span>Move</span></li>
              <li className="flex justify-between"><span>Up</span><span>Rotate</span></li>
              <li className="flex justify-between"><span>Down</span><span>Soft Drop</span></li>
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
