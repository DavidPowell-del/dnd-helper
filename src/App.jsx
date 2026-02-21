import { useEffect } from 'react';
import { useSocket } from './hooks/useSocket';
import useGameStore from './store/gameStore';
import AuthPage from './components/AuthPage';
import LandingPage from './components/LandingPage';
import GameRoom from './components/GameRoom';

function App() {
  const authToken = useGameStore((s) => s.authToken);
  const setAuth = useGameStore((s) => s.setAuth);
  const roomCode = useGameStore((s) => s.roomCode);
  const socketRef = useSocket();

  // Restore auth from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const userJson = localStorage.getItem('authUser');
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson);
        setAuth(token, user);
      } catch {
        localStorage.removeItem('authToken');
        localStorage.removeItem('authUser');
      }
    }
  }, [setAuth]);

  if (!authToken) {
    return <AuthPage />;
  }

  return roomCode ? (
    <GameRoom socketRef={socketRef} />
  ) : (
    <LandingPage socketRef={socketRef} />
  );
}

export default App;
