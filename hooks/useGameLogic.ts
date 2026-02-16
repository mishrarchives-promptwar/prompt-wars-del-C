
import { useState, useCallback, useEffect, useMemo } from 'react';
import { createEmptyStage } from './useStage';
import { randomTetromino, STAGE_WIDTH, TETROMINOS } from '../constants';
import { Player, StageCell, GameState } from '../types';
import { rotateMatrix, checkCollision, sweepRows, updateStageGrid } from '../utils/gameUtils';

export const useGameLogic = () => {
  const [score, setScore] = useState(0);
  const [rows, setRows] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [dropTime, setDropTime] = useState<number | null>(null);

  const [player, setPlayer] = useState<Player>({
    pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
    tetromino: TETROMINOS[0].shape,
    collided: false,
  });

  const [stage, setStage] = useState(createEmptyStage());

  const resetPlayer = useCallback(() => {
    setPlayer({
      pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
      tetromino: randomTetromino().shape,
      collided: false,
    });
  }, []);

  const startGame = useCallback(() => {
    setStage(createEmptyStage());
    setScore(0);
    setRows(0);
    setLevel(1);
    setGameOver(false);
    setDropTime(1000);
    resetPlayer();
  }, [resetPlayer]);

  const drop = useCallback(() => {
    if (!checkCollision(player, stage, { x: 0, y: 1 })) {
      setPlayer(prev => ({ ...prev, pos: { ...prev.pos, y: prev.pos.y + 1 } }));
    } else {
      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
      }
      setPlayer(prev => ({ ...prev, collided: true }));
    }
  }, [player, stage]);

  const movePlayer = useCallback((dir: number) => {
    if (!checkCollision(player, stage, { x: dir, y: 0 })) {
      setPlayer(prev => ({ ...prev, pos: { ...prev.pos, x: prev.pos.x + dir } }));
    }
  }, [player, stage]);

  const rotatePlayer = useCallback((dir: number) => {
    const clonedPlayer = JSON.parse(JSON.stringify(player));
    clonedPlayer.tetromino = rotateMatrix(clonedPlayer.tetromino, dir);

    const pos = clonedPlayer.pos.x;
    let offset = 1;
    while (checkCollision(clonedPlayer, stage, { x: 0, y: 0 })) {
      clonedPlayer.pos.x += offset;
      offset = -(offset + (offset > 0 ? 1 : -1));
      if (offset > clonedPlayer.tetromino[0].length) {
        return; // Rotation failed
      }
    }
    setPlayer(clonedPlayer);
  }, [player, stage]);

  const hardDrop = useCallback(() => {
    let h = 0;
    while (!checkCollision(player, stage, { x: 0, y: h + 1 })) h++;
    setPlayer(prev => ({ ...prev, pos: { ...prev.pos, y: prev.pos.y + h }, collided: true }));
  }, [player, stage]);

  // Stage Update & Row Sweep Effect
  useEffect(() => {
    if (player.collided) {
      const mergedStage = updateStageGrid(stage, player);
      const { newStage, rowsCleared } = sweepRows(mergedStage);
      
      if (rowsCleared > 0) {
        setScore(prev => prev + (rowsCleared * 100 * level));
        setRows(prev => prev + rowsCleared);
        if (rows + rowsCleared > level * 10) {
          setLevel(l => l + 1);
          setDropTime(1000 / (level + 1) + 200);
        }
      }
      
      setStage(newStage);
      resetPlayer();
    } else {
      setStage(prev => updateStageGrid(prev, player));
    }
  }, [player, resetPlayer, level, rows]);

  // Main Ticker
  useEffect(() => {
    const interval = setInterval(() => {
      if (dropTime && !gameOver) drop();
    }, dropTime || 100000);
    return () => clearInterval(interval);
  }, [dropTime, gameOver, drop]);

  const gameState: GameState = useMemo(() => ({
    score, rows, level, gameOver
  }), [score, rows, level, gameOver]);

  return {
    stage,
    gameState,
    startGame,
    movePlayer,
    rotatePlayer,
    hardDrop,
    dropTime
  };
};
