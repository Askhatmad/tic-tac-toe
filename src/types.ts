export type Player = 'X' | 'O';

export type Board = (Player | null)[];

export type GameMode = 'single_local' | 'single_ai' | 'multiplayer';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface GameState {
  board: Board;
  currentPlayer: Player;
  winner: Player | 'draw' | null;
  winningLine: number[] | null;
}

export interface PlayerInfo {
  id: string;
  name: string;
  symbol: Player;
}

export interface Room {
  id: string;
  players: PlayerInfo[];
  state: GameState;
  score: { X: number; O: number; draws: number };
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}
