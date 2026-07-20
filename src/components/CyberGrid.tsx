import React from "react";
import { Board, Player } from "../types.js";
import { motion, AnimatePresence } from "motion/react";

interface CyberGridProps {
  board: Board;
  onCellClick: (index: number) => void;
  currentPlayer: Player;
  winningLine: number[] | null;
  disabled: boolean;
}

export const CyberGrid: React.FC<CyberGridProps> = ({
  board,
  onCellClick,
  currentPlayer,
  winningLine,
  disabled,
}) => {
  // Helper to determine if a cell is part of the winning line
  const isWinningCell = (index: number) => winningLine?.includes(index) || false;

  return (
    <div className="relative w-full max-w-[400px] aspect-square mx-auto" id="cyber-grid-container">
      {/* Sci-Fi Decorative Grid Corners */}
      <div className="absolute -top-3 -left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400 opacity-60 pointer-events-none" />
      <div className="absolute -top-3 -right-3 w-4 h-4 border-t-2 border-r-2 border-cyan-400 opacity-60 pointer-events-none" />
      <div className="absolute -bottom-3 -left-3 w-4 h-4 border-b-2 border-l-2 border-cyan-400 opacity-60 pointer-events-none" />
      <div className="absolute -bottom-3 -right-3 w-4 h-4 border-b-2 border-r-2 border-cyan-400 opacity-60 pointer-events-none" />

      {/* Main 3x3 Matrix Grid */}
      <div className="grid grid-cols-3 grid-rows-3 gap-3 w-full h-full bg-slate-900/10 p-2 rounded-2xl border border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.6)]">
        {board.map((cell, index) => {
          const isWinner = isWinningCell(index);

          return (
            <button
              key={index}
              id={`grid-cell-${index}`}
              onClick={() => !disabled && cell === null && onCellClick(index)}
              disabled={disabled || cell !== null}
              className={`
                relative flex items-center justify-center aspect-square rounded-xl transition-all duration-300 overflow-hidden group outline-none
                ${cell === null && !disabled 
                  ? "bg-slate-900/40 hover:bg-slate-900/70 border-2 border-slate-800 hover:border-cyan-500/50 shadow-[inset_0_0_10px_rgba(6,182,212,0.02)] hover:shadow-[0_0_15px_rgba(6,182,212,0.15)] cursor-pointer" 
                  : "bg-slate-900/60 border-2 border-slate-800"
                }
                ${isWinner ? "border-cyan-500 bg-slate-900/80 shadow-[0_0_25px_rgba(6,182,212,0.3)]" : ""}
              `}
              style={{ minWidth: "44px", minHeight: "44px" }}
            >
              {/* Scanline sub-effect inside cells */}
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-cyan-500/5 to-transparent -translate-y-full group-hover:translate-y-full transition-transform duration-1000 ease-in-out pointer-events-none" />

              {/* holographic index number in very small text */}
              <span className="absolute top-1.5 left-2 font-mono text-[9px] text-slate-600 pointer-events-none">
                0{index + 1}
              </span>

              {/* Cell Value: X, O or Faint Hover Guide */}
              <AnimatePresence mode="wait">
                {cell === "X" ? (
                  <motion.span
                    key="x-symbol"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 220, damping: 14 }}
                    className="text-4xl sm:text-5xl font-black text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)] font-display"
                  >
                    X
                  </motion.span>
                ) : cell === "O" ? (
                  <motion.span
                    key="o-symbol"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 220, damping: 14 }}
                    className="text-4xl sm:text-5xl font-black text-purple-400 drop-shadow-[0_0_15px_rgba(192,38,211,0.7)] font-display"
                  >
                    O
                  </motion.span>
                ) : (
                  // Faint hover hologram showing what symbol would be placed
                  !disabled && (
                    <span
                      className={`
                        text-2xl font-mono opacity-0 group-hover:opacity-10 transition-opacity duration-250 pointer-events-none font-black
                        ${currentPlayer === "X" ? "text-cyan-400" : "text-purple-400"}
                      `}
                    >
                      {currentPlayer}
                    </span>
                  )
                )}
              </AnimatePresence>

              {/* Winning Line Highlights */}
              {isWinner && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className={`absolute inset-0 pointer-events-none rounded-xl border-2
                    ${cell === "X" ? "border-cyan-400 bg-cyan-400/5" : "border-purple-500 bg-purple-500/5"}
                  `}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
