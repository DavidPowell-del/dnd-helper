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

export function emitUploadMap(socket, roomCode, mapImageUrl) {
  socket.emit('upload-map', { roomCode, mapImageUrl });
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

  useEffect(() => {
    // Only connect once
    if (socketRef.current) return;

    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    const {
      setConnected,
      setRoomInfo,
      setRoomState,
      addPlayer,
      removePlayer,
      setMapImage,
      setGridSettings,
      addToken,
      updateToken,
      moveToken,
      deleteToken,
      setFogOfWar,
      assignToken,
      setInitiative,
    } = useGameStore.getState();

    // Connection events
    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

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
    });

    // Player events
    socket.on('player-joined', (data) => {
      addPlayer(data.player ?? data);
    });

    socket.on('player-left', (data) => {
      removePlayer(data.playerId);
    });

    // Map and grid events
    socket.on('map-updated', (data) => {
      setMapImage(data.mapImageUrl ?? data.mapImage ?? data);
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
      setInitiative(data.initiative ?? data);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return socketRef;
}

export default useSocket;
