import { useState } from 'react';
import useGameStore from '../store/gameStore';

function PlayerList() {
  const roomCode = useGameStore((state) => state.roomCode);
  const players = useGameStore((state) => state.players);
  const playerId = useGameStore((state) => state.playerId);
  const role = useGameStore((state) => state.role);

  const [copied, setCopied] = useState(false);

  function handleCopyCode() {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="panel p-4 flex flex-col gap-4">
      {/* Room Code */}
      <div>
        <h3 className="font-display text-gold text-sm mb-2">Room Code</h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-parchment-light text-lg tracking-widest select-all">
            {roomCode}
          </span>
          <button
            onClick={handleCopyCode}
            className="btn-secondary text-xs px-3 py-1"
            title="Copy room code"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Player Count (DM only) */}
      {role === 'dm' && (
        <p className="text-parchment text-sm">
          {players.length} {players.length === 1 ? 'player' : 'players'} connected
        </p>
      )}

      {/* Player List */}
      <div>
        <h3 className="font-display text-gold text-sm mb-2">Adventurers</h3>
        <ul className="flex flex-col gap-2">
          {players.map((player) => {
            const isCurrentUser = player.id === playerId;
            const isDM = player.role === 'dm';

            return (
              <li
                key={player.id}
                className={`flex items-center justify-between px-3 py-2 rounded ${
                  isCurrentUser
                    ? 'bg-dark-panel border border-gold/30'
                    : 'bg-dark-surface'
                }`}
              >
                <span
                  className={`text-sm ${
                    isCurrentUser ? 'text-parchment-light font-semibold' : 'text-parchment'
                  }`}
                >
                  {player.name}
                  {isCurrentUser && (
                    <span className="text-gold-dim text-xs ml-1">(you)</span>
                  )}
                </span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    isDM
                      ? 'bg-gold/20 text-gold'
                      : 'bg-accent-blue/20 text-accent-blue'
                  }`}
                >
                  {isDM ? 'DM' : 'Player'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default PlayerList;
