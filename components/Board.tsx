
import React, { memo } from 'react';
import { StageCell } from '../types';
import { TETROMINOS } from '../constants';

interface BoardProps {
  stage: StageCell[][];
}

/**
 * Cell
 * Memoized sub-component to prevent 200 unnecessary re-renders per tick.
 */
const Cell = memo(({ type, color, status }: { type: string | number; color: string; status: string }) => (
  <div
    className="w-full h-full transition-colors duration-100"
    role="presentation"
    style={{
      backgroundColor: type === 0 ? 'rgba(15, 23, 42, 0.8)' : `rgba(${color}, 0.8)`,
      border: type === 0 ? 'none' : '2px solid rgba(255, 255, 255, 0.1)',
      boxShadow: type === 0 ? 'none' : `inset 0 0 10px rgba(${color}, 0.5)`
    }}
  />
));

Cell.displayName = 'Cell';

const Board: React.FC<BoardProps> = ({ stage }) => {
  return (
    <div 
      className="grid grid-cols-10 grid-rows-20 gap-px bg-slate-800 border-4 border-slate-700 w-80 h-[640px] shadow-2xl relative overflow-hidden"
      role="grid"
      aria-label="Tetris Board"
    >
      {stage.map((row, y) =>
        row.map((cell, x) => (
          <Cell 
            key={`${y}-${x}`}
            type={cell[0]} 
            color={TETROMINOS[cell[0]].color} 
            status={cell[1]} 
          />
        ))
      )}
    </div>
  );
};

export default Board;
