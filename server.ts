import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { Board, GameState, Player, Room, ChatMessage } from "./src/types.js";

// Setup __dirname equivalent in ESM if needed (we are compiling server.ts with esbuild to CJS)
// But just in case, support both runtimes
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

const PORT = 3000;

// Game Room store
const rooms = new Map<string, Room>();
// Map WebSocket connections to player details and room
interface ConnectionDetails {
  ws: WebSocket;
  playerId: string;
  playerName: string;
  roomId?: string;
  symbol?: Player;
}
const clients = new Map<WebSocket, ConnectionDetails>();

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper to check win/draw state
function checkGameState(board: Board): { winner: Player | 'draw' | null; winningLine: number[] | null } {
  for (const combination of WINNING_COMBINATIONS) {
    const [a, b, c] = combination;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, winningLine: combination };
    }
  }
  
  if (board.every(cell => cell !== null)) {
    return { winner: 'draw', winningLine: null };
  }
  
  return { winner: null, winningLine: null };
}

// Generate unique 4-digit alphanumeric code for rooms
function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No confusing chars like I, O, 0, 1
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // Ensure unique
  if (rooms.has(code)) {
    return generateRoomId();
  }
  return code;
}

// Broadcast to room
function broadcastToRoom(roomId: string, message: any) {
  const room = rooms.get(roomId);
  if (!room) return;

  const dataStr = JSON.stringify(message);
  for (const [ws, details] of clients.entries()) {
    if (details.roomId === roomId && ws.readyState === WebSocket.OPEN) {
      ws.send(dataStr);
    }
  }
}

// WebSocket Connection Handler
wss.on("connection", (ws) => {
  const playerId = "p_" + Math.random().toString(36).substring(2, 9);
  clients.set(ws, { ws, playerId, playerName: "Player" });

  ws.on("message", (messageStr: string) => {
    try {
      const packet = JSON.parse(messageStr);
      const { type, payload } = packet;
      const details = clients.get(ws);
      if (!details) return;

      switch (type) {
        case "register": {
          details.playerName = payload.name || `User-${playerId.substring(2, 6)}`;
          ws.send(JSON.stringify({
            type: "registered",
            payload: { playerId, name: details.playerName }
          }));
          break;
        }

        case "create_room": {
          const roomId = generateRoomId();
          const initialRoomState: Room = {
            id: roomId,
            players: [
              { id: playerId, name: details.playerName, symbol: 'X' }
            ],
            state: {
              board: Array(9).fill(null),
              currentPlayer: 'X',
              winner: null,
              winningLine: null
            },
            score: { X: 0, O: 0, draws: 0 }
          };

          rooms.set(roomId, initialRoomState);
          details.roomId = roomId;
          details.symbol = 'X';

          ws.send(JSON.stringify({
            type: "room_created",
            payload: { roomId, symbol: 'X' }
          }));

          broadcastToRoom(roomId, {
            type: "room_state",
            payload: initialRoomState
          });
          break;
        }

        case "join_room": {
          const targetRoomId = (payload.roomId || "").trim().toUpperCase();
          const room = rooms.get(targetRoomId);

          if (!room) {
            ws.send(JSON.stringify({
              type: "error",
              payload: { message: `Matrix sector ${targetRoomId} not found.` }
            }));
            break;
          }

          if (room.players.length >= 2) {
            // Check if player is rejoining
            const existingPlayerIndex = room.players.findIndex(p => p.id === playerId);
            if (existingPlayerIndex !== -1) {
              details.roomId = targetRoomId;
              details.symbol = room.players[existingPlayerIndex].symbol;
              ws.send(JSON.stringify({
                type: "room_joined",
                payload: { roomId: targetRoomId, symbol: details.symbol }
              }));
              broadcastToRoom(targetRoomId, {
                type: "room_state",
                payload: room
              });
            } else {
              ws.send(JSON.stringify({
                type: "error",
                payload: { message: "Sector is fully occupied (Max 2 players)." }
              }));
            }
            break;
          }

          // Determine missing symbol
          const assignedSymbol: Player = room.players[0].symbol === 'X' ? 'O' : 'X';
          
          room.players.push({
            id: playerId,
            name: details.playerName,
            symbol: assignedSymbol
          });

          details.roomId = targetRoomId;
          details.symbol = assignedSymbol;

          ws.send(JSON.stringify({
            type: "room_joined",
            payload: { roomId: targetRoomId, symbol: assignedSymbol }
          }));

          // Send system notification about player joining
          const systemMsg: ChatMessage = {
            id: "sys_" + Date.now(),
            senderId: "system",
            senderName: "NEXUS SECURE",
            text: `${details.playerName} joined sector. Uplink established.`,
            timestamp: Date.now(),
            isSystem: true
          };

          broadcastToRoom(targetRoomId, {
            type: "room_state",
            payload: room
          });

          broadcastToRoom(targetRoomId, {
            type: "chat_message",
            payload: systemMsg
          });
          break;
        }

        case "make_move": {
          const { roomId } = details;
          if (!roomId) return;

          const room = rooms.get(roomId);
          if (!room) return;

          const { index } = payload;
          const gameState = room.state;

          // Validations
          if (gameState.winner) return; // already finished
          if (gameState.currentPlayer !== details.symbol) return; // not turn
          if (gameState.board[index] !== null) return; // already occupied

          // Perform move
          gameState.board[index] = details.symbol;

          // Check win conditions
          const { winner, winningLine } = checkGameState(gameState.board);
          gameState.winner = winner;
          gameState.winningLine = winningLine;

          if (winner) {
            if (winner === 'draw') {
              room.score.draws += 1;
            } else {
              room.score[winner] += 1;
            }
          } else {
            // Toggle turn
            gameState.currentPlayer = gameState.currentPlayer === 'X' ? 'O' : 'X';
          }

          broadcastToRoom(roomId, {
            type: "room_state",
            payload: room
          });
          break;
        }

        case "reset_game": {
          const { roomId } = details;
          if (!roomId) return;

          const room = rooms.get(roomId);
          if (!room) return;

          // Reset Board but alternating starting player
          room.state.board = Array(9).fill(null);
          // Let the winner begin or keep alternating
          const lastWinner = room.state.winner;
          room.state.currentPlayer = lastWinner && lastWinner !== 'draw' ? lastWinner : 'X';
          room.state.winner = null;
          room.state.winningLine = null;

          const resetMsg: ChatMessage = {
            id: "sys_" + Date.now(),
            senderId: "system",
            senderName: "SYSTEM CODE",
            text: "Grid flushed. Regenerating battlefield...",
            timestamp: Date.now(),
            isSystem: true
          };

          broadcastToRoom(roomId, {
            type: "room_state",
            payload: room
          });

          broadcastToRoom(roomId, {
            type: "chat_message",
            payload: resetMsg
          });
          break;
        }

        case "send_chat": {
          const { roomId } = details;
          if (!roomId) return;

          const chatMsg: ChatMessage = {
            id: "msg_" + Math.random().toString(36).substring(2, 9),
            senderId: playerId,
            senderName: details.playerName,
            text: payload.text,
            timestamp: Date.now()
          };

          broadcastToRoom(roomId, {
            type: "chat_message",
            payload: chatMsg
          });
          break;
        }

        case "leave_room": {
          handleUserExit(ws);
          break;
        }
      }
    } catch (e) {
      console.error("Socket packet processing error", e);
    }
  });

  ws.on("close", () => {
    handleUserExit(ws);
    clients.delete(ws);
  });
});

function handleUserExit(ws: WebSocket) {
  const details = clients.get(ws);
  if (!details || !details.roomId) return;

  const { roomId, playerId, playerName } = details;
  const room = rooms.get(roomId);

  if (room) {
    // Remove player
    room.players = room.players.filter(p => p.id !== playerId);

    details.roomId = undefined;
    details.symbol = undefined;

    if (room.players.length === 0) {
      // Empty room, destroy after buffer
      rooms.delete(roomId);
    } else {
      // Send message to remaining player
      const leaveMsg: ChatMessage = {
        id: "sys_" + Date.now(),
        senderId: "system",
        senderName: "CONNECTION LOST",
        text: `${playerName} disconnected. Grid connection offline.`,
        timestamp: Date.now(),
        isSystem: true
      };

      // If playing, reset game since other player left
      room.state.board = Array(9).fill(null);
      room.state.winner = null;
      room.state.winningLine = null;
      room.state.currentPlayer = 'X';

      // The remaining player becomes X
      room.players[0].symbol = 'X';
      // Find remaining client to update their client-side symbol
      for (const [clientWs, clientDetails] of clients.entries()) {
        if (clientDetails.playerId === room.players[0].id) {
          clientDetails.symbol = 'X';
          clientWs.send(JSON.stringify({
            type: "symbol_assignment",
            payload: { symbol: 'X' }
          }));
          break;
        }
      }

      broadcastToRoom(roomId, {
        type: "room_state",
        payload: room
      });

      broadcastToRoom(roomId, {
        type: "chat_message",
        payload: leaveMsg
      });
    }
  }
}

// REST endpoints
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "online", clients: clients.size, activeRooms: rooms.size });
});

// Serve frontend assets
async function setupViteOrStatic() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
}

setupViteOrStatic().then(() => {
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[Futuristic TicTacServer] booted on port ${PORT}`);
  });
});
