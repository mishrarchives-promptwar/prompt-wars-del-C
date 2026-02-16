
export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export interface Player {
  pos: { x: number; y: number };
  tetromino: (string | number)[][];
  collided: boolean;
}

export type StageCell = [string | number, string];

export interface GameStats {
  lastScore: number;
  highScore: number;
  totalLines: number;
  gamesPlayed: number;
}

export interface UserProfile {
  name: string;
  email: string;
  picture: string;
}

export interface GameState {
  score: number;
  rows: number;
  level: number;
  gameOver: boolean;
}
