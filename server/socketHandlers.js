import { v4 as uuidv4 } from 'uuid';
import {
  createRoom,
  getRoom,
  addPlayer,
  removePlayer,
  updateMap,
  updateGrid,
  addToken,
  updateToken,
  moveToken,
  deleteToken,
  updateFog,
  assignToken,
  updateInitiative,
} from './rooms.js';

function findPlayerBySocketId(room, socketId) {
  return room.players.find((p) => p.socketId === socketId);
}

function isDM(room, socketId) {
  return room.dmSocketId === socketId;
}

export default function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // --- create-room ---
    socket.on('create-room', ({ roomName }) => {
      const room = createRoom(roomName);
      room.dmSocketId = socket.id;
      socket.join(room.id);
      socket.emit('room-created', { roomCode: room.id, roomState: room, playerId: null, role: 'dm', roomName: room.name });
      console.log(`Room created: ${room.id} (${roomName}) by DM ${socket.id}`);
    });

    // --- join-room ---
    socket.on('join-room', ({ roomCode, playerName }) => {
      const room = getRoom(roomCode);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const player = {
        id: uuidv4(),
        socketId: socket.id,
        name: playerName,
        role: 'player',
        tokenId: null,
      };

      addPlayer(roomCode, player);
      socket.join(roomCode);

      socket.emit('room-joined', {
        roomState: room,
        playerId: player.id,
        role: 'player',
        roomCode: roomCode,
        roomName: room.name,
      });

      socket.to(roomCode).emit('player-joined', { player });
      console.log(`Player "${playerName}" (${player.id}) joined room ${roomCode}`);
    });

    // --- upload-map ---
    socket.on('upload-map', ({ roomCode, mapImageUrl }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can upload a map' });
        return;
      }

      updateMap(roomCode, mapImageUrl);
      io.to(roomCode).emit('map-updated', { mapImageUrl });
    });

    // --- update-grid ---
    socket.on('update-grid', ({ roomCode, gridSettings }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can update grid settings' });
        return;
      }

      updateGrid(roomCode, gridSettings);
      io.to(roomCode).emit('grid-updated', { gridSettings: room.gridSettings });
    });

    // --- add-token ---
    socket.on('add-token', ({ roomCode, token }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can add tokens' });
        return;
      }

      if (!token.id) {
        token.id = uuidv4();
      }
      const added = addToken(roomCode, token);
      io.to(roomCode).emit('token-added', { token: added });
    });

    // --- update-token ---
    socket.on('update-token', ({ roomCode, tokenId, changes }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      // DM or token owner can update
      const token = room.tokens.find((t) => t.id === tokenId);
      if (!token) return;

      const player = findPlayerBySocketId(room, socket.id);
      if (!isDM(room, socket.id) && (!player || token.ownerId !== player.id)) {
        socket.emit('error', { message: 'Not authorized to update this token' });
        return;
      }

      const updated = updateToken(roomCode, tokenId, changes);
      io.to(roomCode).emit('token-updated', { tokenId, token: updated });
    });

    // --- move-token ---
    socket.on('move-token', ({ roomCode, tokenId, newPosition }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      // DM or token owner can move
      const token = room.tokens.find((t) => t.id === tokenId);
      if (!token) return;

      const player = findPlayerBySocketId(room, socket.id);
      if (!isDM(room, socket.id) && (!player || token.ownerId !== player.id)) {
        socket.emit('error', { message: 'Not authorized to move this token' });
        return;
      }

      moveToken(roomCode, tokenId, newPosition);
      io.to(roomCode).emit('token-moved', { tokenId, newPosition });
    });

    // --- delete-token ---
    socket.on('delete-token', ({ roomCode, tokenId }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can delete tokens' });
        return;
      }

      deleteToken(roomCode, tokenId);
      io.to(roomCode).emit('token-deleted', { tokenId });
    });

    // --- update-fog ---
    socket.on('update-fog', ({ roomCode, fogOfWar }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can update fog of war' });
        return;
      }

      if (fogOfWar.enabled !== undefined) {
        room.fogOfWar.enabled = fogOfWar.enabled;
      }
      if (fogOfWar.revealedCells !== undefined) {
        updateFog(roomCode, fogOfWar.revealedCells);
      }
      io.to(roomCode).emit('fog-updated', { fogOfWar: room.fogOfWar });
    });

    // --- assign-token ---
    socket.on('assign-token', ({ roomCode, tokenId, playerId }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can assign tokens' });
        return;
      }

      const token = assignToken(roomCode, tokenId, playerId);
      if (token) {
        io.to(roomCode).emit('token-assigned', { tokenId, playerId });
      }
    });

    // --- update-initiative ---
    socket.on('update-initiative', ({ roomCode, initiative }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('error', { message: 'Only the DM can update initiative' });
        return;
      }

      updateInitiative(roomCode, initiative);
      io.to(roomCode).emit('initiative-updated', { initiative: room.initiative });
    });

    // --- disconnect ---
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);

      // Iterate through all rooms to find where this socket was
      // We need to access the rooms Map indirectly through getRoom,
      // but we don't have a listRooms function, so we use io.sockets.adapter.rooms
      // to find which rooms this socket was in.
      // However, socket.rooms is already cleared on disconnect, so we
      // need to search through all rooms in the store.

      // We'll import the rooms Map directly for disconnect handling.
      // Since we can't iterate the Map through the exported functions,
      // we'll track room memberships via socket data.
      // A pragmatic approach: iterate all socket.io adapter rooms.

      const adapterRooms = io.sockets.adapter.rooms;
      // The adapter rooms include both socket-id rooms and named rooms.
      // We only care about named rooms (room codes are 6 uppercase chars).
      for (const [roomCode] of adapterRooms) {
        if (!/^[A-Z]{6}$/.test(roomCode)) continue;

        const room = getRoom(roomCode);
        if (!room) continue;

        // Check if this socket was the DM
        if (room.dmSocketId === socket.id) {
          room.dmSocketId = null;
          console.log(`DM disconnected from room ${roomCode}`);
          io.to(roomCode).emit('dm-disconnected');
          continue;
        }

        // Check if this socket was a player
        const player = findPlayerBySocketId(room, socket.id);
        if (player) {
          removePlayer(roomCode, player.id);
          io.to(roomCode).emit('player-left', { playerId: player.id, playerName: player.name });
          console.log(`Player "${player.name}" left room ${roomCode}`);
        }
      }
    });
  });
}
