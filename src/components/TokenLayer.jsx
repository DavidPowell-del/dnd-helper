import { Group } from 'react-konva';
import Token from './Token';
import useGameStore from '../store/gameStore';
import { emitMoveToken } from '../hooks/useSocket';
import { getVisibleTokenData } from '../utils/visibility';
import { movementCrossesWall } from '../utils/collision';

function TokenLayer({ socketRef }) {
  const tokens = useGameStore((state) => state.tokens);
  const gridSettings = useGameStore((state) => state.gridSettings);
  const role = useGameStore((state) => state.role);
  const playerId = useGameStore((state) => state.playerId);
  const roomCode = useGameStore((state) => state.roomCode);
  const initiative = useGameStore((state) => state.initiative);
  const movementUsed = useGameStore((state) => state.movementUsed);
  const addMovement = useGameStore((state) => state.addMovement);
  const openCharacterPanel = useGameStore((state) => state.openCharacterPanel);
  const walls = useGameStore((state) => state.walls);

  const { feetPerSquare = 5 } = gridSettings;

  // Sort entries by initiative descending to match displayed order
  const sortedEntries = [...(initiative.entries || [])].sort((a, b) => b.initiative - a.initiative);

  // Determine the currently active initiative token id
  const activeTokenId =
    initiative.active &&
    sortedEntries.length > 0 &&
    sortedEntries[initiative.currentIndex]
      ? sortedEntries[initiative.currentIndex].tokenId
      : null;

  function canTokenMove(token) {
    // DM can always move any token
    if (role === 'dm') return true;

    // Must own the token
    if (token.ownerId !== playerId) return false;

    // If combat is not active, free movement
    if (!initiative.active) return true;

    // During combat, only the active token can move
    return token.id === activeTokenId;
  }

  function getMaxMoveSquares(token) {
    const speed = token.stats?.speed ?? 30;
    return Math.floor(speed / feetPerSquare);
  }

  function getRemainingSquares(token) {
    const max = getMaxMoveSquares(token);
    const used = movementUsed[token.id] || 0;
    return Math.max(0, max - used);
  }

  function handleDragEnd(tokenId, newPosition) {
    if (!socketRef.current || !roomCode) return;

    const token = tokens.find((t) => t.id === tokenId);
    if (!token) return;

    // Check wall collision (everyone is blocked by walls)
    const { cellSize, offsetX = 0, offsetY = 0 } = gridSettings;
    if (movementCrossesWall(token.position, newPosition, walls, cellSize, offsetX, offsetY)) {
      // Reject move — token will snap back
      return;
    }

    // Calculate distance moved (Chebyshev distance for grid movement)
    const dx = Math.abs(newPosition.x - token.position.x);
    const dy = Math.abs(newPosition.y - token.position.y);
    const squaresMoved = Math.max(dx, dy);

    // DM bypasses movement limits
    if (role !== 'dm' && initiative.active) {
      const remaining = getRemainingSquares(token);
      if (squaresMoved > remaining) {
        // Reject move — token will snap back via next render
        return;
      }
      addMovement(tokenId, squaresMoved);
    }

    emitMoveToken(socketRef.current, roomCode, tokenId, newPosition);
  }

  function handleDblClick(token) {
    const currentUser = { role, id: playerId };
    const visibleData = getVisibleTokenData(token, currentUser);
    openCharacterPanel(visibleData);
  }

  return (
    <Group>
      {tokens.map((token) => {
        const isDraggable = canTokenMove(token);
        const isActive = token.id === activeTokenId;
        const remaining = getRemainingSquares(token);
        const maxSquares = getMaxMoveSquares(token);

        // Show movement range only for the active token during combat
        const showRange = initiative.active && isActive;

        return (
          <Token
            key={token.id}
            token={token}
            gridSettings={gridSettings}
            isDraggable={isDraggable}
            onDragEnd={handleDragEnd}
            onDblClick={() => handleDblClick(token)}
            isActive={isActive}
            showRange={showRange}
            remainingSquares={remaining}
            maxSquares={maxSquares}
          />
        );
      })}
    </Group>
  );
}

export default TokenLayer;
