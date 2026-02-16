
import { useState, useEffect, useCallback } from 'react';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../constants';
import { Player, StageCell } from '../types';

export const createEmptyStage = (): StageCell[][] =>
  Array.from(Array(STAGE_HEIGHT), () =>
    new Array(STAGE_WIDTH).fill([0, 'clear'])
  );

export const useStage = (player: Player, resetPlayer: () => void) => {
  const [stage, setStage] = useState(createEmptyStage());
  const [rowsCleared, setRowsCleared] = useState(0);

  useEffect(() => {
    setRowsCleared(0);

    const sweepRows = (newStage: StageCell[][]): StageCell[][] =>
      newStage.reduce((acc, row) => {
        if (row.findIndex((cell) => cell[0] === 0) === -1) {
          setRowsCleared((prev) => prev + 1);
          acc.unshift(new Array(newStage[0].length).fill([0, 'clear']) as StageCell[]);
          return acc;
        }
        acc.push(row);
        return acc;
      }, [] as StageCell[][]);

    const updateStage = (prevStage: StageCell[][]) => {
      // First flush the stage
      const newStage = prevStage.map((row) =>
        row.map((cell) => (cell[1] === 'clear' ? [0, 'clear'] : cell)) as StageCell[]
      );

      // Then draw the tetromino
      player.tetromino.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            newStage[y + player.pos.y][x + player.pos.x] = [
              value,
              `${player.collided ? 'merged' : 'clear'}`,
            ];
          }
        });
      });

      // Check if we collided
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
