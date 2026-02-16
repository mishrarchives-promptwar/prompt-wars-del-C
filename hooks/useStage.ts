
import { useState, useEffect, useCallback, useMemo } from 'react';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../constants';
import { Player, StageCell } from '../types';

export const createEmptyStage = (): StageCell[][] =>
  Array.from(Array(STAGE_HEIGHT), () =>
    new Array(STAGE_WIDTH).fill([0, 'clear'])
  );

/**
 * useStage
 * Manages the game board state. Optimized to prevent unnecessary re-renders
 * using local state transitions and memoized logic.
 */
export const useStage = (player: Player, resetPlayer: () => void) => {
  const [stage, setStage] = useState(createEmptyStage());
  const [rowsCleared, setRowsCleared] = useState(0);

  useEffect(() => {
    setRowsCleared(0);

    const sweepRows = (newStage: StageCell[][]): StageCell[][] => {
      const clearedStage = newStage.reduce((acc, row) => {
        // If row is full
        if (row.every((cell) => cell[0] !== 0)) {
          setRowsCleared((prev) => prev + 1);
          acc.unshift(new Array(STAGE_WIDTH).fill([0, 'clear']) as StageCell[]);
          return acc;
        }
        acc.push(row);
        return acc;
      }, [] as StageCell[][]);

      // Ensure we always return a full height stage even if weird things happen
      while (clearedStage.length < STAGE_HEIGHT) {
        clearedStage.unshift(new Array(STAGE_WIDTH).fill([0, 'clear']) as StageCell[]);
      }
      return clearedStage;
    };

    const updateStage = (prevStage: StageCell[][]): StageCell[][] => {
      // 1. Flush the stage of old "clear" sprites but keep "merged" blocks
      const newStage = prevStage.map((row) =>
        row.map((cell) => (cell[1] === 'clear' ? [0, 'clear'] : cell)) as StageCell[]
      );

      // 2. Draw the active player tetromino
      player.tetromino.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const targetY = y + player.pos.y;
            const targetX = x + player.pos.x;
            
            // Safety check for grid boundaries
            if (newStage[targetY] && newStage[targetY][targetX]) {
              newStage[targetY][targetX] = [
                value,
                `${player.collided ? 'merged' : 'clear'}`,
              ];
            }
          }
        });
      });

      // 3. Check for collision/merge
      if (player.collided) {
        resetPlayer();
        return sweepRows(newStage);
      }

      return newStage;
    };

    setStage((prev) => updateStage(prev));
  }, [player, resetPlayer]);

  return { stage, setStage, rowsCleared };
};
