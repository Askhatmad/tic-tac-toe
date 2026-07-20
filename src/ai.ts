import { Board, Player } from "./types.js";

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper to check if a player won
function checkWinner(board: Board, player: Player): boolean {
  return WINNING_COMBINATIONS.some(combination => 
    combination.every(index => board[index] === player)
  );
}

// Get all empty indices
function getEmptyIndices(board: Board): number[] {
  return board
    .map((cell, index) => (cell === null ? index : null))
    .filter((val): val is number => val !== null);
}

// Minimax algorithm for perfect play
function minimax(
  board: Board,
  depth: number,
  isMaxing: boolean,
  aiPlayer: Player,
  humanPlayer: Player
): { score: number; index?: number } {
  const emptySpots = getEmptyIndices(board);

  // Base cases
  if (checkWinner(board, aiPlayer)) {
    return { score: 10 - depth };
  }
  if (checkWinner(board, humanPlayer)) {
    return { score: depth - 10 };
  }
  if (emptySpots.length === 0) {
    return { score: 0 };
  }

  if (isMaxing) {
    let bestScore = -Infinity;
    let bestIndex: number | undefined;

    for (const index of emptySpots) {
      board[index] = aiPlayer;
      const result = minimax(board, depth + 1, false, aiPlayer, humanPlayer);
      board[index] = null; // Backtrack

      if (result.score > bestScore) {
        bestScore = result.score;
        bestIndex = index;
      }
    }
    return { score: bestScore, index: bestIndex };
  } else {
    let bestScore = Infinity;
    let bestIndex: number | undefined;

    for (const index of emptySpots) {
      board[index] = humanPlayer;
      const result = minimax(board, depth + 1, true, aiPlayer, humanPlayer);
      board[index] = null; // Backtrack

      if (result.score < bestScore) {
        bestScore = result.score;
        bestIndex = index;
      }
    }
    return { score: bestScore, index: bestIndex };
  }
}

// Main AI action coordinator
export function getBestMove(
  board: Board,
  aiPlayer: Player,
  difficulty: "easy" | "medium" | "hard"
): number {
  const emptySpots = getEmptyIndices(board);
  if (emptySpots.length === 0) return -1;

  const humanPlayer: Player = aiPlayer === "X" ? "O" : "X";

  // 1. HARD DIFFICULTY: Perfect minimax play
  if (difficulty === "hard") {
    // Optimization: If the board is completely empty, pick center or random corner to save time
    if (emptySpots.length === 9) {
      const preferredOpeners = [4, 0, 2, 6, 8];
      return preferredOpeners[Math.floor(Math.random() * preferredOpeners.length)];
    }
    const result = minimax(board, 0, true, aiPlayer, humanPlayer);
    return result.index !== undefined ? result.index : emptySpots[0];
  }

  // 2. MEDIUM DIFFICULTY: Tactical block/win + semi-random
  if (difficulty === "medium") {
    // A. Check if AI can win in this turn
    for (const index of emptySpots) {
      board[index] = aiPlayer;
      const wins = checkWinner(board, aiPlayer);
      board[index] = null;
      if (wins) return index;
    }

    // B. Check if Human is about to win and block them
    for (const index of emptySpots) {
      board[index] = humanPlayer;
      const blocks = checkWinner(board, humanPlayer);
      board[index] = null;
      if (blocks) return index;
    }

    // C. Otherwise, take Center if available (70% chance)
    if (board[4] === null && Math.random() < 0.7) {
      return 4;
    }

    // D. Pick a random move
    return emptySpots[Math.floor(Math.random() * emptySpots.length)];
  }

  // 3. EASY DIFFICULTY: 100% randomized moves with standard pause
  return emptySpots[Math.floor(Math.random() * emptySpots.length)];
}
