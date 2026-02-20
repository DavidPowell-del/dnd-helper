import { Group } from 'react-konva';
import Token from './Token';
import useGameStore from '../store/gameStore';
import { emitMoveToken } from '../hooks/useSocket';
import { getVisibleTokenData } from '../utils/visibility';

function TokenLayer({ socketRef }) {
  const tokens = useGameStore((state) => state.tokens);
  const gridSettings = useGameStore((state) => state.gridSettings);
  const role = useGameStore((state) => state.role);
  const playerId = useGameStore((state) => state.playerId);
  const roomCode = useGameStore((state) => state.roomCode);
  const initiative = useGameStore((state) => state.initiative);
  const openCharacterPanel = useGameStore((state) => state.openCharacterPanel);

  // Determine the currently active initiative token id
  const activeTokenId =
    initiative.active &&
    initiative.entries.length > 0 &&
    initiative.entries[initiative.currentIndex]
      ? initiative.entries[initiative.currentIndex].tokenId
      : null;

  function handleDragEnd(tokenId, newPosition) {
    if (!socketRef.current || !roomCode) return;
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
        // Determine if this token is draggable by the current user
        const isDraggable = role === 'dm' || token.ownerId === playerId;

        // Check if this token is the active initiative combatant
        const isActive = token.id === activeTokenId;

        return (
          <Token
            key={token.id}
            token={token}
            gridSettings={gridSettings}
            isDraggable={isDraggable}
            onDragEnd={handleDragEnd}
            onDblClick={() => handleDblClick(token)}
            isActive={isActive}
          />
        );
      })}
    </Group>
  );
}

export default TokenLayer;
