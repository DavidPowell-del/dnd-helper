import { useState } from 'react';
import useGameStore from '../store/gameStore';
import { emitUpdateInitiative } from '../hooks/useSocket';

function generateId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function InitiativeTracker({ socketRef }) {
  const initiative = useGameStore((state) => state.initiative);
  const tokens = useGameStore((state) => state.tokens);
  const role = useGameStore((state) => state.role);
  const roomCode = useGameStore((state) => state.roomCode);
  const resetMovement = useGameStore((state) => state.resetMovement);

  const [selectedTokenId, setSelectedTokenId] = useState('');
  const [initiativeValue, setInitiativeValue] = useState('');

  const { entries = [], currentIndex = 0, active = false } = initiative;

  // Sort entries by initiative descending
  const sorted = [...entries].sort((a, b) => b.initiative - a.initiative);

  function emit(newInitiative) {
    useGameStore.getState().setInitiative(newInitiative);
    if (socketRef?.current) {
      emitUpdateInitiative(socketRef.current, roomCode, newInitiative);
    }
  }

  // --- DM Actions ---
  function handleToggleCombat() {
    resetMovement();
    emit({
      ...initiative,
      active: !active,
      currentIndex: 0,
    });
  }

  function handleNextTurn() {
    if (sorted.length === 0) return;

    resetMovement();
    const nextIndex = (currentIndex + 1) % sorted.length;
    emit({
      ...initiative,
      currentIndex: nextIndex,
    });
  }

  function handleAddCombatant(e) {
    e.preventDefault();
    if (!selectedTokenId || initiativeValue === '') return;

    const token = tokens.find((t) => t.id === selectedTokenId);
    if (!token) return;

    const newEntry = {
      id: generateId(),
      name: token.name,
      initiative: Number(initiativeValue),
      tokenId: token.id,
    };

    emit({
      ...initiative,
      entries: [...entries, newEntry],
    });

    setSelectedTokenId('');
    setInitiativeValue('');
  }

  function handleRemoveEntry(entryId) {
    const newEntries = entries.filter((e) => e.id !== entryId);
    // Adjust currentIndex if needed
    const newIndex = Math.min(currentIndex, Math.max(newEntries.length - 1, 0));
    emit({
      ...initiative,
      entries: newEntries,
      currentIndex: newIndex,
    });
  }

  // --- Shared list rendering ---
  function renderList() {
    if (sorted.length === 0) {
      return (
        <p className="text-parchment-dark text-sm italic text-center py-4">
          No combatants
        </p>
      );
    }

    return (
      <ul className="flex flex-col gap-1">
        {sorted.map((entry, idx) => {
          const isActive = active && idx === currentIndex;

          return (
            <li
              key={entry.id}
              className={`flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors ${
                isActive
                  ? 'bg-gold/10 border-l-3 border-gold text-parchment-light font-semibold'
                  : 'bg-dark-bg/50 border-l-3 border-transparent text-parchment'
              }`}
            >
              {/* Initiative value */}
              <span
                className={`font-mono text-sm w-7 text-right ${
                  isActive ? 'text-gold' : 'text-parchment-dark'
                }`}
              >
                {entry.initiative}
              </span>

              {/* Name */}
              <span className="flex-1 truncate">{entry.name}</span>

              {/* Remove button (DM only) */}
              {role === 'dm' && (
                <button
                  onClick={() => handleRemoveEntry(entry.id)}
                  className="text-parchment-dark hover:text-hp-red transition-colors text-xs w-5 h-5 flex items-center justify-center rounded hover:bg-dark-surface"
                  aria-label={`Remove ${entry.name}`}
                >
                  &times;
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="panel p-4 flex flex-col gap-3">
      {/* Header */}
      <h3 className="font-display text-gold text-sm">Initiative</h3>

      {/* DM Controls */}
      {role === 'dm' && (
        <div className="flex flex-col gap-3">
          {/* Start / End Combat */}
          <button
            onClick={handleToggleCombat}
            className={active ? 'btn-secondary text-sm w-full' : 'btn-primary text-sm w-full'}
          >
            {active ? 'End Combat' : 'Start Combat'}
          </button>

          {/* Next Turn (only when active) */}
          {active && sorted.length > 0 && (
            <button onClick={handleNextTurn} className="btn-primary text-sm w-full">
              Next Turn
            </button>
          )}
        </div>
      )}

      {/* Combatant List */}
      {renderList()}

      {/* Add Combatant Form (DM only) */}
      {role === 'dm' && (
        <form onSubmit={handleAddCombatant} className="flex flex-col gap-2 pt-2 border-t border-parchment-dark/20">
          <span className="text-parchment-dark text-xs uppercase tracking-wide">
            Add Combatant
          </span>

          <select
            value={selectedTokenId}
            onChange={(e) => setSelectedTokenId(e.target.value)}
            className="w-full text-sm"
          >
            <option value="">Select token...</option>
            {tokens.map((token) => (
              <option key={token.id} value={token.id}>
                {token.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="number"
              value={initiativeValue}
              onChange={(e) => setInitiativeValue(e.target.value)}
              placeholder="Init"
              className="flex-1 text-sm"
            />
            <button
              type="submit"
              disabled={!selectedTokenId || initiativeValue === ''}
              className="btn-primary text-sm px-4 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default InitiativeTracker;
