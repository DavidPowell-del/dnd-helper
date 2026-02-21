import { useEffect, useCallback } from 'react';
import useGameStore from '../store/gameStore';
import { emitMoveToken } from '../hooks/useSocket';
import { movementCrossesWall } from '../utils/collision';
import MapCanvas from './MapCanvas';
import Toolbar from './Toolbar';
import PlayerList from './PlayerList';
import TokenEditor from './TokenEditor';
import CharacterPanel from './CharacterPanel';
import InitiativeTracker from './InitiativeTracker';

const ARROW_KEYS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export default function GameRoom({ socketRef }) {
  const showTokenEditor = useGameStore((s) => s.showTokenEditor);
  const characterPanelToken = useGameStore((s) => s.characterPanelToken);
  const leaveRoom = useGameStore((s) => s.leaveRoom);

  const handleKeyDown = useCallback((e) => {
    const dir = ARROW_KEYS[e.key];
    if (!dir) return;

    // Don't capture arrow keys if user is typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

    e.preventDefault();

    const { tokens, role, playerId, roomCode, initiative, movementUsed, addMovement, gridSettings, walls } = useGameStore.getState();
    const { feetPerSquare = 5, cellSize = 40, offsetX = 0, offsetY = 0 } = gridSettings;

    // Sort entries by initiative descending to match displayed order
    const sortedEntries = [...(initiative.entries || [])].sort((a, b) => b.initiative - a.initiative);

    const activeTokenId =
      initiative.active && sortedEntries.length > 0 && sortedEntries[initiative.currentIndex]
        ? sortedEntries[initiative.currentIndex].tokenId
        : null;

    // Find the token this user can move
    let tokenToMove = null;

    if (role === 'dm') {
      // DM moves the active token during combat, or nothing with arrows outside combat
      if (activeTokenId) {
        tokenToMove = tokens.find((t) => t.id === activeTokenId);
      }
    } else {
      // Player moves their own token
      const ownedTokens = tokens.filter((t) => t.ownerId === playerId);
      if (initiative.active) {
        // During combat, can only move if it's their turn
        tokenToMove = ownedTokens.find((t) => t.id === activeTokenId);
      } else {
        // Outside combat, move their first owned token
        tokenToMove = ownedTokens[0];
      }
    }

    if (!tokenToMove || !socketRef.current) return;

    const newPosition = {
      x: tokenToMove.position.x + dir.x,
      y: tokenToMove.position.y + dir.y,
    };

    // Check wall collision
    if (movementCrossesWall(tokenToMove.position, newPosition, walls, cellSize, offsetX, offsetY)) {
      return;
    }

    // Check movement limits during combat (except for DM)
    if (initiative.active && role !== 'dm') {
      const speed = tokenToMove.stats?.speed ?? 30;
      const maxSquares = Math.floor(speed / feetPerSquare);
      const used = movementUsed[tokenToMove.id] || 0;
      if (used >= maxSquares) return;
      addMovement(tokenToMove.id, 1);
    }

    emitMoveToken(socketRef.current, roomCode, tokenToMove.id, newPosition);
  }, [socketRef]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-bg">
      {/* Left sidebar — Toolbar */}
      <Toolbar socketRef={socketRef} />

      {/* Center — Map Canvas */}
      <div className="flex-1 relative">
        <MapCanvas socketRef={socketRef} />
        {/* Leave Room button */}
        <button
          onClick={leaveRoom}
          className="absolute top-3 right-3 bg-dark-bg/80 border border-parchment-dark/30 text-parchment-dark hover:text-parchment hover:border-parchment rounded px-3 py-1.5 text-xs transition-colors z-10"
        >
          Leave Room
        </button>
      </div>

      {/* Right sidebar */}
      <div className="w-64 flex flex-col gap-2 p-2 overflow-y-auto">
        <PlayerList />
        <InitiativeTracker socketRef={socketRef} />
      </div>

      {/* Modals */}
      {showTokenEditor && <TokenEditor socketRef={socketRef} />}
      {characterPanelToken && <CharacterPanel />}
    </div>
  );
}
