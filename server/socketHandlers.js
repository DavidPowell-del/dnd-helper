import { v4 as uuidv4 } from 'uuid';
import {
  createRoom,
  getRoom,
  addPlayer,
  removePlayer,
  addPlacedMap,
  updatePlacedMap,
  removePlacedMap,
  addWall,
  removeWall,
  clearWalls,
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
      room.dmUserId = socket.userId;
      socket.join(room.id);
      socket.emit('room-created', { roomCode: room.id, roomState: room, playerId: null, role: 'dm', roomName: room.name });
      console.log(`Room created: ${room.id} (${roomName}) by DM ${socket.userName}`);
    });

    // --- join-room ---
    socket.on('join-room', ({ roomCode, playerName }) => {
      const room = getRoom(roomCode);
      if (!room) {
        socket.emit('app-error', { message: 'Room not found' });
        return;
      }

      if (!room.dmSocketId) {
        socket.emit('app-error', { message: 'The Dungeon Master is not online. You can only join when the DM is connected.' });
        return;
      }

      const player = {
        id: uuidv4(),
        socketId: socket.id,
        userId: socket.userId,
        name: playerName || socket.userName,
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
      console.log(`Player "${player.name}" (${player.id}) joined room ${roomCode}`);
    });

    // --- rejoin-room ---
    socket.on('rejoin-room', ({ roomCode, role: requestedRole, playerName }) => {
      const room = getRoom(roomCode);
      if (!room) {
        socket.emit('app-error', { message: 'Room not found' });
        return;
      }

      if (requestedRole === 'dm') {
        // Reclaim DM role
        room.dmSocketId = socket.id;
        room.dmUserId = socket.userId;
        socket.join(roomCode);
        socket.emit('room-created', {
          roomCode: room.id,
          roomState: room,
          playerId: null,
          role: 'dm',
          roomName: room.name,
        });
        console.log(`DM rejoined room ${roomCode}`);
      } else {
        // Rejoin as player — DM must be online
        if (!room.dmSocketId) {
          socket.emit('app-error', { message: 'The Dungeon Master is not online. You can only join when the DM is connected.' });
          return;
        }

        const player = {
          id: uuidv4(),
          socketId: socket.id,
          userId: socket.userId,
          name: playerName || socket.userName || 'Adventurer',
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
        console.log(`Player "${player.name}" rejoined room ${roomCode}`);
      }
    });

    // --- place-map ---
    socket.on('place-map', ({ roomCode, map }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('app-error', { message: 'Only the DM can place maps' });
        return;
      }

      if (!map.id) map.id = uuidv4();
      const placed = addPlacedMap(roomCode, map);
      io.to(roomCode).emit('map-placed', { map: placed });
    });

    // --- update-placed-map ---
    socket.on('update-placed-map', ({ roomCode, mapId, changes }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) return;

      updatePlacedMap(roomCode, mapId, changes);
      io.to(roomCode).emit('placed-map-updated', { mapId, changes });
    });

    // --- remove-placed-map ---
    socket.on('remove-placed-map', ({ roomCode, mapId }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) return;

      removePlacedMap(roomCode, mapId);
      io.to(roomCode).emit('placed-map-removed', { mapId });
    });

    // --- add-wall ---
    socket.on('add-wall', ({ roomCode, wall }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) return;

      if (!wall.id) wall.id = uuidv4();
      const added = addWall(roomCode, wall);
      io.to(roomCode).emit('wall-added', { wall: added });
    });

    // --- remove-wall ---
    socket.on('remove-wall', ({ roomCode, wallId }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) return;

      removeWall(roomCode, wallId);
      io.to(roomCode).emit('wall-removed', { wallId });
    });

    // --- clear-walls ---
    socket.on('clear-walls', ({ roomCode }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) return;

      clearWalls(roomCode);
      io.to(roomCode).emit('walls-cleared');
    });

    // --- update-grid ---
    socket.on('update-grid', ({ roomCode, gridSettings }) => {
      const room = getRoom(roomCode);
      if (!room) return;
      if (!isDM(room, socket.id)) {
        socket.emit('app-error', { message: 'Only the DM can update grid settings' });
        return;
      }

      updateGrid(roomCode, gridSettings);
      io.to(roomCode).emit('grid-updated', { gridSettings: room.gridSettings });
    });

    // --- add-token ---
    socket.on('add-token', ({ roomCode, token }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      // Both DM and players can add tokens
      const player = findPlayerBySocketId(room, socket.id);
      if (!isDM(room, socket.id) && !player) {
        socket.emit('app-error', { message: 'Not authorized to add tokens' });
        return;
      }

      if (!token.id) {
        token.id = uuidv4();
      }

      // If a player creates a token, auto-assign ownership to them
      if (player && !isDM(room, socket.id)) {
        token.ownerId = player.id;
        token.type = 'player';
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
        socket.emit('app-error', { message: 'Not authorized to update this token' });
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
        socket.emit('app-error', { message: 'Not authorized to move this token' });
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
        socket.emit('app-error', { message: 'Only the DM can delete tokens' });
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
        socket.emit('app-error', { message: 'Only the DM can update fog of war' });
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
        socket.emit('app-error', { message: 'Only the DM can assign tokens' });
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
        socket.emit('app-error', { message: 'Only the DM can update initiative' });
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
