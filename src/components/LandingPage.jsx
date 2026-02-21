import { useState, useEffect } from 'react';
import { emitCreateRoom, emitJoinRoom, emitRejoinRoom } from '../hooks/useSocket';
import useGameStore from '../store/gameStore';

function LandingPage({ socketRef }) {
  const [roomName, setRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const userName = useGameStore((s) => s.userName);
  const [playerName, setPlayerName] = useState(userName || '');
  const [roomHistory, setRoomHistory] = useState([]);
  const errorMessage = useGameStore((s) => s.errorMessage);
  const clearErrorMessage = useGameStore((s) => s.clearErrorMessage);
  const logout = useGameStore((s) => s.logout);

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem('roomHistory') || '[]');
      setRoomHistory(history);
    } catch {
      setRoomHistory([]);
    }
  }, []);

  function handleCreate(e) {
    e.preventDefault();
    if (!socketRef.current || !roomName.trim()) return;
    clearErrorMessage();
    emitCreateRoom(socketRef.current, roomName.trim());
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!socketRef.current || !joinCode.trim() || !playerName.trim()) return;
    clearErrorMessage();
    emitJoinRoom(socketRef.current, joinCode.trim().toUpperCase(), playerName.trim());
  }

  function handleRejoin(entry) {
    if (!socketRef.current) return;
    clearErrorMessage();
    emitRejoinRoom(socketRef.current, entry.roomCode, entry.role, playerName.trim() || 'Adventurer');
  }

  function handleRemoveFromHistory(roomCode) {
    const updated = roomHistory.filter((h) => h.roomCode !== roomCode);
    setRoomHistory(updated);
    localStorage.setItem('roomHistory', JSON.stringify(updated));
  }

  function handleCodeChange(e) {
    setJoinCode(e.target.value.toUpperCase().slice(0, 6));
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-3xl flex items-center justify-between mb-2">
        <span className="text-parchment text-sm">
          Welcome, <span className="text-gold font-semibold">{userName}</span>
        </span>
        <button
          onClick={logout}
          className="text-parchment-dark hover:text-hp-red text-sm border border-parchment-dark/30 rounded px-3 py-1 transition-colors"
        >
          Logout
        </button>
      </div>
      <h1 className="font-display text-gold text-5xl md:text-6xl mb-12 text-center tracking-wide">
        Dungeon Helper
      </h1>

      {errorMessage && (
        <div className="w-full max-w-3xl mb-6 bg-hp-red/20 border border-hp-red/50 rounded-lg p-4 flex items-center justify-between">
          <span className="text-parchment text-sm">{errorMessage}</span>
          <button
            onClick={clearErrorMessage}
            className="text-parchment-dark hover:text-parchment text-lg ml-4"
          >
            &times;
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-3xl">
        {/* Create Room Card */}
        <div className="panel p-8 flex-1">
          <h2 className="font-display text-gold text-xl mb-6 text-center">
            Forge a New Realm
          </h2>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <label className="text-parchment text-sm font-semibold">
              Room Name
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="e.g. The Dragon's Lair"
              className="w-full"
            />
            <button type="submit" className="btn-primary mt-2 w-full">
              Create Room
            </button>
          </form>
        </div>

        {/* Join Room Card */}
        <div className="panel p-8 flex-1">
          <h2 className="font-display text-gold text-xl mb-6 text-center">
            Join the Adventure
          </h2>
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <label className="text-parchment text-sm font-semibold">
              Room Code
            </label>
            <input
              type="text"
              value={joinCode}
              onChange={handleCodeChange}
              placeholder="ABC123"
              maxLength={6}
              className="w-full uppercase tracking-widest text-center font-mono"
            />
            <label className="text-parchment text-sm font-semibold">
              Your Name
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="e.g. Gandalf"
              className="w-full"
            />
            <button type="submit" className="btn-primary mt-2 w-full">
              Join Room
            </button>
          </form>
        </div>
      </div>

      {/* Room History */}
      {roomHistory.length > 0 && (
        <div className="w-full max-w-3xl mt-10">
          <h2 className="font-display text-gold text-xl mb-4 text-center">
            Your Worlds
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {roomHistory.map((entry) => (
              <div
                key={entry.roomCode}
                className="panel p-4 flex flex-col gap-2 hover:border-gold/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-parchment text-sm truncate">
                      {entry.roomName}
                    </h3>
                    <span className="font-mono text-parchment-dark text-xs tracking-widest">
                      {entry.roomCode}
                    </span>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-semibold shrink-0 ${
                      entry.role === 'dm'
                        ? 'bg-gold/20 text-gold'
                        : 'bg-parchment-dark/20 text-parchment'
                    }`}
                  >
                    {entry.role === 'dm' ? 'DM' : 'Player'}
                  </span>
                </div>
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={() => handleRejoin(entry)}
                    className="btn-primary flex-1 text-xs py-1.5"
                  >
                    Rejoin
                  </button>
                  <button
                    onClick={() => handleRemoveFromHistory(entry.roomCode)}
                    className="text-parchment-dark hover:text-hp-red text-xs px-2 py-1.5 border border-parchment-dark/30 rounded transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
