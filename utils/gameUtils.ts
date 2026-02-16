
import { STAGE_WIDTH, STAGE_HEIGHT, TETROMINOS } from '../constants';
import { Player, StageCell } from '../types';

/**
 * PURE FUNCTIONS
 * These functions have no side effects and are purely mathematical/logical.
 */

export const rotateMatrix = (matrix: (string | number)[][], dir: number): (string | number)[][] => {
  const transposed = matrix.map((_, index) => matrix.map((col) => col[index]));
  if (dir > 0) return transposed.map((row) => row.reverse());
  return transposed.reverse();
};

export const checkCollision = (
  player: Player,
  stage: StageCell[][],
  { x: moveX, y: moveY }: { x: number; y: number }
): boolean => {
  for (let y = 0; y < player.tetromino.length; y += 1) {
    for (let x = 0; x < player.tetromino[y].length; x += 1) {
      if (player.tetromino[y][x] !== 0) {
        const targetY = y + player.pos.y + moveY;
        const targetX = x + player.pos.x + moveX;

        if (
          !stage[targetY] ||
          !stage[targetY][targetX] ||
          stage[targetY][targetX][1] !== 'clear'
        ) {
          return true;
        }
      }
    }
  }
  return false;
};

export const sweepRows = (stage: StageCell[][]): { newStage: StageCell[][]; rowsCleared: number } => {
  let rowsClearedCount = 0;
  const newStage = stage.reduce((acc, row) => {
    if (row.every((cell) => cell[0] !== 0)) {
      rowsClearedCount++;
      acc.unshift(new Array(STAGE_WIDTH).fill([0, 'clear']) as StageCell[]);
      return acc;
    }
    acc.push(row);
    return acc;
  }, [] as StageCell[][]);

  return { newStage, rowsCleared: rowsClearedCount };
};

export const updateStageGrid = (
  prevStage: StageCell[][],
  player: Player
): StageCell[][] => {
  // 1. Reset cleared areas
  const newStage = prevStage.map((row) =>
    row.map((cell) => (cell[1] === 'clear' ? [0, 'clear'] : cell)) as StageCell[]
  );

  // 2. Draw active tetromino
  player.tetromino.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        const targetY = y + player.pos.y;
        const targetX = x + player.pos.x;
        if (newStage[targetY] && newStage[targetY][targetX]) {
          newStage[targetY][targetX] = [
            value,
            `${player.collided ? 'merged' : 'clear'}`,
          ];
        }
      }
    });
  });

  return newStage;
};
