
import React from 'react';
import { StageCell } from '../types';
import { TETROMINOS } from '../constants';

interface BoardProps {
  stage: StageCell[][];
}

const Board: React.FC<BoardProps> = ({ stage }) => {
  return (
    <div className="grid grid-cols-10 grid-rows-20 gap-px bg-slate-800 border-4 border-slate-700 w-80 h-[640px] shadow-2xl relative overflow-hidden">
      {stage.map((row) =>
        row.map((cell, x) => (
          <div
            key={x}
            className="w-full h-full transition-colors duration-100"
            style={{
              backgroundColor: cell[0] === 0 ? 'rgba(15, 23, 42, 0.8)' : `rgba(${TETROMINOS[cell[0]].color}, 0.8)`,
              border: cell[0] === 0 ? 'none' : '2px solid rgba(255, 255, 255, 0.1)',
              boxShadow: cell[0] === 0 ? 'none' : `inset 0 0 10px rgba(${TETROMINOS[cell[0]].color}, 0.5)`
            }}
          />
        ))
      )}
    </div>
  );
};

export default Board;
