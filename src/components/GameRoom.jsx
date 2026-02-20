import useGameStore from '../store/gameStore';
import MapCanvas from './MapCanvas';
import Toolbar from './Toolbar';
import PlayerList from './PlayerList';
import TokenEditor from './TokenEditor';
import CharacterPanel from './CharacterPanel';
import InitiativeTracker from './InitiativeTracker';

export default function GameRoom({ socketRef }) {
  const role = useGameStore((s) => s.role);
  const showTokenEditor = useGameStore((s) => s.showTokenEditor);
  const characterPanelToken = useGameStore((s) => s.characterPanelToken);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-bg">
      {/* Left sidebar — Toolbar */}
      <Toolbar socketRef={socketRef} />

      {/* Center — Map Canvas */}
      <div className="flex-1 relative">
        <MapCanvas socketRef={socketRef} />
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
