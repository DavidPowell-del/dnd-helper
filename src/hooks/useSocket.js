import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import useGameStore from '../store/gameStore';

// --- Emit helpers ---

export function emitCreateRoom(socket, roomName) {
  socket.emit('create-room', { roomName });
}

export function emitJoinRoom(socket, roomCode, playerName) {
  socket.emit('join-room', { roomCode, playerName });
}

export function emitRejoinRoom(socket, roomCode, role, playerName) {
  socket.emit('rejoin-room', { roomCode, role, playerName });
}

export function emitPlaceMap(socket, roomCode, map) {
  socket.emit('place-map', { roomCode, map });
}

export function emitUpdatePlacedMap(socket, roomCode, mapId, changes) {
  socket.emit('update-placed-map', { roomCode, mapId, changes });
}

export function emitRemovePlacedMap(socket, roomCode, mapId) {
  socket.emit('remove-placed-map', { roomCode, mapId });
}

export function emitAddWall(socket, roomCode, wall) {
  socket.emit('add-wall', { roomCode, wall });
}

export function emitRemoveWall(socket, roomCode, wallId) {
  socket.emit('remove-wall', { roomCode, wallId });
}

export function emitClearWalls(socket, roomCode) {
  socket.emit('clear-walls', { roomCode });
}

export function emitUpdateGrid(socket, roomCode, gridSettings) {
  socket.emit('update-grid', { roomCode, gridSettings });
}

export function emitAddToken(socket, roomCode, token) {
  socket.emit('add-token', { roomCode, token });
}

export function emitUpdateToken(socket, roomCode, tokenId, changes) {
  socket.emit('update-token', { roomCode, tokenId, changes });
}

export function emitMoveToken(socket, roomCode, tokenId, newPosition) {
  socket.emit('move-token', { roomCode, tokenId, newPosition });
}

export function emitDeleteToken(socket, roomCode, tokenId) {
  socket.emit('delete-token', { roomCode, tokenId });
}

export function emitUpdateFog(socket, roomCode, fogOfWar) {
  socket.emit('update-fog', { roomCode, fogOfWar });
}

export function emitAssignToken(socket, roomCode, tokenId, playerId) {
  socket.emit('assign-token', { roomCode, tokenId, playerId });
}

export function emitUpdateInitiative(socket, roomCode, initiative) {
  socket.emit('update-initiative', { roomCode, initiative });
}

// --- Hook ---

export function useSocket() {
  const socketRef = useRef(null);
  const authToken = useGameStore((s) => s.authToken);

  useEffect(() => {
    // Don't connect without auth
    if (!authToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Disconnect old socket if token changed
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    const socket = io('/', {
      transports: ['websocket', 'polling'],
      auth: { token: authToken },
    });
    socketRef.current = socket;

    const {
      setConnected,
      setRoomInfo,
      setRoomState,
      addPlayer,
      removePlayer,
      addPlacedMap,
      updatePlacedMap,
      removePlacedMap,
      addToMapLibrary,
      addWall,
      removeWall,
      clearWalls,
      setGridSettings,
      addToken,
      updateToken,
      moveToken,
      deleteToken,
      setFogOfWar,
      assignToken,
      setInitiative,
      resetMovement,
      setErrorMessage,
    } = useGameStore.getState();

    // Connection events
    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('app-error', (data) => {
      setErrorMessage(data.message || 'An error occurred');
    });

    function saveRoomToHistory(roomCode, roomName, role) {
      try {
        const history = JSON.parse(localStorage.getItem('roomHistory') || '[]');
        const existing = history.findIndex((h) => h.roomCode === roomCode);
        const entry = { roomCode, roomName: roomName || roomCode, role, joinedAt: Date.now() };
        if (existing >= 0) history[existing] = entry;
        else history.unshift(entry);
        localStorage.setItem('roomHistory', JSON.stringify(history.slice(0, 20)));
      } catch {}
    }

    // Room events
    socket.on('room-created', (data) => {
      setRoomInfo({
        roomCode: data.roomCode,
        playerId: data.playerId,
        role: data.role,
        roomName: data.roomName,
      });
      if (data.roomState) {
        setRoomState(data.roomState);
      }
      saveRoomToHistory(data.roomCode, data.roomName, data.role);
    });

    socket.on('room-joined', (data) => {
      setRoomInfo({
        roomCode: data.roomCode,
        playerId: data.playerId,
        role: data.role,
        roomName: data.roomName,
      });
      if (data.roomState) {
        setRoomState(data.roomState);
      }
      saveRoomToHistory(data.roomCode, data.roomName, data.role);
    });

    // Player events
    socket.on('player-joined', (data) => {
      addPlayer(data.player ?? data);
    });

    socket.on('player-left', (data) => {
      removePlayer(data.playerId);
    });

    // Map events
    socket.on('map-placed', (data) => {
      const map = data.map ?? data;
      addPlacedMap(map);
      if (map.url) addToMapLibrary(map.url);
    });

    socket.on('placed-map-updated', (data) => {
      updatePlacedMap(data.mapId, data.changes);
    });

    socket.on('placed-map-removed', (data) => {
      removePlacedMap(data.mapId);
    });

    // Wall events
    socket.on('wall-added', (data) => {
      addWall(data.wall ?? data);
    });

    socket.on('wall-removed', (data) => {
      removeWall(data.wallId);
    });

    socket.on('walls-cleared', () => {
      clearWalls();
    });

    socket.on('grid-updated', (data) => {
      setGridSettings(data.gridSettings ?? data);
    });

    // Token events
    socket.on('token-added', (data) => {
      addToken(data.token ?? data);
    });

    socket.on('token-updated', (data) => {
      updateToken(data.tokenId, data.changes ?? data.token ?? data);
    });

    socket.on('token-moved', (data) => {
      moveToken(data.tokenId, data.newPosition);
    });

    socket.on('token-deleted', (data) => {
      deleteToken(data.tokenId);
    });

    socket.on('token-assigned', (data) => {
      assignToken(data.tokenId, data.playerId);
    });

    // Fog of war events
    socket.on('fog-updated', (data) => {
      setFogOfWar(data.fogOfWar ?? data);
    });

    // Initiative events
    socket.on('initiative-updated', (data) => {
      resetMovement();
      setInitiative(data.initiative ?? data);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [authToken]);

  return socketRef;
}

export default useSocket;
