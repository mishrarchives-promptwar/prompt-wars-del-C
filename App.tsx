
import React, { useState, useEffect } from 'react';
import { usePlayer } from './hooks/usePlayer';
import { useStage, createEmptyStage } from './hooks/useStage';
import { driveService } from './services/googleDrive';
import { useGoogleAuth } from './hooks/useGoogleAuth';
import { GameStats } from './types';
import Board from './components/Board';
import DirectorBox from './components/DirectorBox';

const App: React.FC = () => {
  // --- AUTH & USER STATE ---
  const { 
    token, 
    user, 
    login, 
    requestDriveAccess, 
    error: authError, 
    isLoading: authLoading, 
    isAvailable: authAvailable,
    needsDrivePermission
  } = useGoogleAuth();
  
  const [stats, setStats] = useState<GameStats>({ lastScore: 0, highScore: 0, totalLines: 0, gamesPlayed: 0 });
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

  // --- DRIVE PERSISTENCE ---
  useEffect(() => {
    if (token) {
      const sync = async () => {
        try {
          const fileId = await driveService.findStatsFile(token);
          setStatsFileId(fileId);
          if (fileId) {
            const loadedStats = await driveService.downloadStats(token, fileId);
            setStats(loadedStats);
          }
        } catch (e) {
          console.error("Drive Sync Error:", e);
        }
      };
      sync();
    }
  }, [token]);

  const saveToDrive = async (finalScore: number, finalRows: number) => {
    const newStats: GameStats = {
      lastScore: finalScore,
      highScore: Math.max(stats.highScore, finalScore),
      totalLines: stats.totalLines + finalRows,
      gamesPlayed: stats.gamesPlayed + 1,
    };
    setStats(newStats);

    if (!token) return;
    try {
      await driveService.uploadStats(token, newStats, statsFileId);
    } catch (e) {
      console.error("Failed to save stats to Drive", e);
    }
  };

  // --- GAME LOGIC ---
  const movePlayer = (dir: number) => {
    if (!checkCollision(player, stage, { x: dir, y: 0 })) {
      updatePlayerPos({ x: dir, y: 0, collided: false });
    }
  };

  const startGame = () => {
    setStage(createEmptyStage());
    setDropTime(1000);
    resetPlayer();
    setScore(0);
    setRows(0);
    setLevel(1);
    setGameOver(false);
  };

  const drop = () => {
    if (rows > level * 10) {
      setLevel(prev => prev + 1);
      setDropTime(1000 / (level + 1) + 200);
    }

    if (!checkCollision(player, stage, { x: 0, y: 1 })) {
      updatePlayerPos({ x: 0, y: 1, collided: false });
    } else {
      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
        saveToDrive(score, rows);
        setDirectorTrigger(prev => prev + 1);
      }
      updatePlayerPos({ x: 0, y: 0, collided: true });
    }
  };

  const handleKeyUp = ({ keyCode }: { keyCode: number }) => {
    if (!gameOver && keyCode === 40) {
      setDropTime(1000 / (level + 1) + 200);
    }
  };

  const move = (e: React.KeyboardEvent) => {
    if (!gameOver) {
      if (e.keyCode === 37) movePlayer(-1);
      else if (e.keyCode === 39) movePlayer(1);
      else if (e.keyCode === 40) { setDropTime(null); drop(); }
      else if (e.keyCode === 38) playerRotate(stage, 1);
      else if (e.keyCode === 32) {
        let h = 0;
        while (!checkCollision(player, stage, { x: 0, y: h + 1 })) h++;
        updatePlayerPos({ x: 0, y: h, collided: true });
      }
    }
  };

  useEffect(() => {
    if (rowsCleared > 0) {
      setScore(prev => prev + (rowsCleared * 100 * level));
      setRows(prev => prev + rowsCleared);
      setDirectorTrigger(prev => prev + 1);
    }
  }, [rowsCleared, level]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (dropTime !== null && !gameOver) drop();
    }, dropTime || 100000);
    return () => clearInterval(interval);
  }, [dropTime, gameOver, player, stage]);

  return (
    <div 
      className="min-h-screen bg-slate-950 flex items-center justify-center p-4 focus:outline-none select-none"
      onKeyDown={move}
      onKeyUp={handleKeyUp}
      tabIndex={0}
    >
      <div className="max-w-6xl w-full flex flex-col md:flex-row gap-12 items-start justify-center">
        
        {/* Left Side: Stats & User */}
        <div className="w-full md:w-72 space-y-6">
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl">
            {user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <img src={user.picture} alt={user.name} className="w-12 h-12 rounded-full border-2 border-emerald-500" />
                  <div className="overflow-hidden">
                    <h2 className="font-bold text-slate-100 truncate">{user.name}</h2>
                    <p className={`text-[10px] uppercase tracking-tighter font-bold ${token ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {token ? 'Cloud Connected' : 'Identity Only'}
                    </p>
                  </div>
                </div>
                
                {needsDrivePermission && !token && (
                  <button 
                    onClick={requestDriveAccess}
                    disabled={authLoading}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {authLoading ? 'Authorizing...' : 'Enable Cloud Sync'}
                  </button>
                )}
              </div>
            ) : (
              <button 
                onClick={login}
                disabled={authLoading}
                className={`w-full py-3 rounded-lg transition-all flex flex-col items-center justify-center gap-1 border shadow-sm ${
                  authAvailable 
                    ? "bg-white text-slate-900 font-bold border-transparent hover:bg-slate-100 active:scale-[0.98]" 
                    : "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:border-slate-600 active:scale-[0.98]"
                } disabled:opacity-50`}
              >
                {authAvailable ? (
                  <div className="flex items-center justify-center gap-2">
                    <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="G" />
                    <span>{authLoading ? 'Connecting...' : 'Login with Google'}</span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-300 font-bold uppercase">Guest Mode</p>
                    <p className="text-[10px] text-slate-500 italic">Click to try Login</p>
                  </>
                )}
              </button>
            )}

            {authError && (
              <div className="mt-4 p-2 bg-red-500/10 border border-red-500/50 rounded text-[10px] text-red-400 font-mono">
                {authError}
              </div>
            )}

            <div className="space-y-4 mt-6">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">High Score</span>
                <span className="text-emerald-400 font-mono text-lg">{stats.highScore}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Total Lines</span>
                <span className="text-slate-200 font-mono">{stats.totalLines}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Games Played</span>
                <span className="text-slate-200 font-mono">{stats.gamesPlayed}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Score</p>
              <p className="text-3xl font-mono text-emerald-500">{score}</p>
            </div>
            <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Level</p>
              <p className="text-3xl font-mono text-blue-500">{level}</p>
            </div>
          </div>
        </div>

        {/* Center: Game Board */}
        <div className="relative group">
          <Board stage={stage} />
          {(!dropTime || gameOver) && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-10 rounded">
              <div className="text-center p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-[280px]">
                <h1 className="text-4xl font-black text-white mb-2 italic tracking-tighter">AI BRICKS</h1>
                <p className="text-slate-400 text-[10px] mb-8 uppercase tracking-[0.2em]">Director's Cut</p>
                {gameOver && (
                   <div className="mb-8">
                     <p className="text-red-500 font-bold text-xl uppercase mb-2">Cut!</p>
                     <p className="text-slate-300">Final Score: <span className="text-white font-mono">{score}</span></p>
                   </div>
                )}
                <button 
                  onClick={startGame}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-full transition-all hover:scale-105 active:scale-95 shadow-lg shadow-emerald-500/20"
                >
                  {gameOver ? 'TAKE TWO' : 'ACTION!'}
                </button>
                {!user && authAvailable && <p className="mt-4 text-[10px] text-slate-500">Recognizing browser account...</p>}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Director Box */}
        <div className="w-full md:w-auto">
          <DirectorBox gameState={{ score, rows, level, gameOver }} trigger={directorTrigger} />
          
          <div className="mt-12 text-slate-500 text-[10px] uppercase tracking-widest space-y-4">
             <p className="font-bold text-slate-400">Controls</p>
             <div className="space-y-1">
               <div className="flex justify-between"><span>ARROWS</span><span>Move & Spin</span></div>
               <div className="flex justify-between"><span>SPACE</span><span>Hard Drop</span></div>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default App;
