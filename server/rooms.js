import { v4 as uuidv4 } from 'uuid';

const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // Ensure uniqueness
  if (rooms.has(code)) {
    return generateRoomCode();
  }
  return code;
}

export function createRoom(roomName) {
  const id = generateRoomCode();
  const room = {
    id,
    name: roomName,
    dmSocketId: null,
    createdAt: Date.now(),
    placedMaps: [],
    walls: [],
    gridSettings: {
      cellSize: 40,
      offsetX: 0,
      offsetY: 0,
      visible: true,
      color: 'rgba(255,255,255,0.3)',
    },
    fogOfWar: {
      enabled: false,
      revealedCells: [],
    },
    tokens: [],
    players: [],
    initiative: {
      entries: [],    // { id, name, initiative, tokenId }
      currentIndex: 0,
      active: false,
    },
  };
  rooms.set(id, room);
  return room;
}

export function getRoom(roomCode) {
  return rooms.get(roomCode);
}

export function deleteRoom(roomCode) {
  rooms.delete(roomCode);
}

export function addPlayer(roomCode, player) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  room.players.push(player);
  return player;
}

export function removePlayer(roomCode, playerId) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.players = room.players.filter((p) => p.id !== playerId);
}

export function addPlacedMap(roomCode, map) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  room.placedMaps.push(map);
  return map;
}

export function updatePlacedMap(roomCode, mapId, changes) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const map = room.placedMaps.find((m) => m.id === mapId);
  if (!map) return null;
  Object.assign(map, changes);
  return map;
}

export function removePlacedMap(roomCode, mapId) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.placedMaps = room.placedMaps.filter((m) => m.id !== mapId);
}

export function addWall(roomCode, wall) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  room.walls.push(wall);
  return wall;
}

export function removeWall(roomCode, wallId) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.walls = room.walls.filter((w) => w.id !== wallId);
}

export function clearWalls(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.walls = [];
}

export function updateGrid(roomCode, gridSettings) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.gridSettings = { ...room.gridSettings, ...gridSettings };
}

export function addToken(roomCode, token) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  if (!token.id) {
    token.id = uuidv4();
  }
  room.tokens.push(token);
  return token;
}

export function updateToken(roomCode, tokenId, changes) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const token = room.tokens.find((t) => t.id === tokenId);
  if (!token) return null;
  Object.assign(token, changes);
  return token;
}

export function moveToken(roomCode, tokenId, newPosition) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const token = room.tokens.find((t) => t.id === tokenId);
  if (!token) return null;
  token.position = newPosition;
  return token;
}

export function deleteToken(roomCode, tokenId) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.tokens = room.tokens.filter((t) => t.id !== tokenId);
}

export function updateFog(roomCode, revealedCells) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.fogOfWar.revealedCells = revealedCells;
}

export function assignToken(roomCode, tokenId, playerId) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const token = room.tokens.find((t) => t.id === tokenId);
  if (!token) return null;
  token.ownerId = playerId;
  return token;
}

export function updateInitiative(roomCode, initiative) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.initiative = { ...room.initiative, ...initiative };
}
