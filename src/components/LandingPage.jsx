import { useState } from 'react';
import { emitCreateRoom, emitJoinRoom } from '../hooks/useSocket';

function LandingPage({ socketRef }) {
  const [roomName, setRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [playerName, setPlayerName] = useState('');

  function handleCreate(e) {
    e.preventDefault();
    if (!socketRef.current || !roomName.trim()) return;
    emitCreateRoom(socketRef.current, roomName.trim());
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!socketRef.current || !joinCode.trim() || !playerName.trim()) return;
    emitJoinRoom(socketRef.current, joinCode.trim().toUpperCase(), playerName.trim());
  }

  function handleCodeChange(e) {
    setJoinCode(e.target.value.toUpperCase().slice(0, 6));
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <h1 className="font-display text-gold text-5xl md:text-6xl mb-12 text-center tracking-wide">
        D&D Battle Map
      </h1>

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
    </div>
  );
}

export default LandingPage;
