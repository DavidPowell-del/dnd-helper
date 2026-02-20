import { useSocket } from './hooks/useSocket';
import useGameStore from './store/gameStore';
import LandingPage from './components/LandingPage';
import GameRoom from './components/GameRoom';

function App() {
  const socketRef = useSocket();
  const roomCode = useGameStore((state) => state.roomCode);

  return roomCode ? (
    <GameRoom socketRef={socketRef} />
  ) : (
    <LandingPage socketRef={socketRef} />
  );
}

export default App;
