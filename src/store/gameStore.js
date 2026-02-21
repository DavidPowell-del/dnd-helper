import { create } from 'zustand';

const initialState = {
  // Auth
  authToken: null,
  userId: null,
  userEmail: null,
  userName: null,

  // Connection
  connected: false,
  roomCode: null,
  playerId: null,
  role: null, // 'dm' or 'player'

  // Room state
  roomName: '',
  placedMaps: [], // [{ id, url, position: {x, y}, scale: 1, rotation: 0 }]
  mapLibrary: [],
  walls: [], // [{ id, x1, y1, x2, y2 }] in world pixel coords
  gridSettings: {
    cellSize: 40,
    offsetX: 0,
    offsetY: 0,
    visible: true,
    color: 'rgba(255,255,255,0.3)',
    feetPerSquare: 5,
  },
  fogOfWar: {
    enabled: false,
    revealedCells: [],
  },
  tokens: [],
  players: [],
  initiative: {
    entries: [],
    currentIndex: 0,
    active: false,
  },

  // Movement tracking: { [tokenId]: numberOfSquaresMoved }
  movementUsed: {},

  // UI state
  selectedTokenId: null,
  characterPanelToken: null,
  showTokenEditor: false,
  editingToken: null,
  errorMessage: null,
};

const useGameStore = create((set) => ({
  ...initialState,

  // Auth actions
  setAuth: (token, user) =>
    set({
      authToken: token,
      userId: user.id,
      userEmail: user.email,
      userName: user.displayName,
    }),

  logout: () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    set({ authToken: null, userId: null, userEmail: null, userName: null, roomCode: null });
  },

  // Connection actions
  setConnected: (connected) => set({ connected }),

  setRoomInfo: ({ roomCode, playerId, role, roomName }) =>
    set({ roomCode, playerId, role, roomName }),

  setRoomState: (roomState) =>
    set({
      ...(roomState.placedMaps !== undefined && { placedMaps: roomState.placedMaps }),
      ...(roomState.mapLibrary !== undefined && { mapLibrary: roomState.mapLibrary }),
      ...(roomState.walls !== undefined && { walls: roomState.walls }),
      ...(roomState.gridSettings !== undefined && { gridSettings: roomState.gridSettings }),
      ...(roomState.fogOfWar !== undefined && { fogOfWar: roomState.fogOfWar }),
      ...(roomState.tokens !== undefined && { tokens: roomState.tokens }),
      ...(roomState.players !== undefined && { players: roomState.players }),
      ...(roomState.initiative !== undefined && { initiative: roomState.initiative }),
      ...(roomState.roomName !== undefined && { roomName: roomState.roomName }),
    }),

  // Map and grid actions
  setPlacedMaps: (placedMaps) => set({ placedMaps }),

  addPlacedMap: (map) =>
    set((state) => ({ placedMaps: [...state.placedMaps, map] })),

  updatePlacedMap: (mapId, changes) =>
    set((state) => ({
      placedMaps: state.placedMaps.map((m) =>
        m.id === mapId ? { ...m, ...changes } : m
      ),
    })),

  removePlacedMap: (mapId) =>
    set((state) => ({
      placedMaps: state.placedMaps.filter((m) => m.id !== mapId),
    })),

  addToMapLibrary: (url) =>
    set((state) => ({
      mapLibrary: state.mapLibrary.includes(url)
        ? state.mapLibrary
        : [...state.mapLibrary, url],
    })),

  removeFromMapLibrary: (url) =>
    set((state) => ({
      mapLibrary: state.mapLibrary.filter((u) => u !== url),
    })),

  // Wall actions
  setWalls: (walls) => set({ walls }),

  addWall: (wall) =>
    set((state) => ({ walls: [...state.walls, wall] })),

  removeWall: (wallId) =>
    set((state) => ({
      walls: state.walls.filter((w) => w.id !== wallId),
    })),

  clearWalls: () => set({ walls: [] }),

  setGridSettings: (settings) => set({ gridSettings: settings }),

  setFogOfWar: (fogOfWar) => set({ fogOfWar }),

  // Token actions
  setTokens: (tokens) => set({ tokens }),

  addToken: (token) =>
    set((state) => ({ tokens: [...state.tokens, token] })),

  updateToken: (tokenId, changes) =>
    set((state) => ({
      tokens: state.tokens.map((t) =>
        t.id === tokenId ? { ...t, ...changes } : t
      ),
    })),

  moveToken: (tokenId, newPosition) =>
    set((state) => ({
      tokens: state.tokens.map((t) =>
        t.id === tokenId ? { ...t, position: newPosition } : t
      ),
    })),

  deleteToken: (tokenId) =>
    set((state) => ({
      tokens: state.tokens.filter((t) => t.id !== tokenId),
    })),

  assignToken: (tokenId, playerId) =>
    set((state) => ({
      tokens: state.tokens.map((t) =>
        t.id === tokenId ? { ...t, ownerId: playerId } : t
      ),
    })),

  // Player actions
  setPlayers: (players) => set({ players }),

  addPlayer: (player) =>
    set((state) => ({ players: [...state.players, player] })),

  removePlayer: (playerId) =>
    set((state) => ({
      players: state.players.filter((p) => p.id !== playerId),
    })),

  // Initiative actions
  setInitiative: (initiative) => set({ initiative }),

  // Movement tracking
  addMovement: (tokenId, squares) =>
    set((state) => ({
      movementUsed: {
        ...state.movementUsed,
        [tokenId]: (state.movementUsed[tokenId] || 0) + squares,
      },
    })),

  resetMovement: () => set({ movementUsed: {} }),

  // UI actions
  setSelectedTokenId: (id) => set({ selectedTokenId: id }),

  openCharacterPanel: (tokenData) => set({ characterPanelToken: tokenData }),

  closeCharacterPanel: () => set({ characterPanelToken: null }),

  openTokenEditor: (token) =>
    set({ showTokenEditor: true, editingToken: token }),

  closeTokenEditor: () =>
    set({ showTokenEditor: false, editingToken: null }),

  setErrorMessage: (msg) => set({ errorMessage: msg }),
  clearErrorMessage: () => set({ errorMessage: null }),

  // Leave room — save to history and reset
  leaveRoom: () =>
    set((state) => {
      if (state.roomCode) {
        try {
          const history = JSON.parse(localStorage.getItem('roomHistory') || '[]');
          const existing = history.findIndex((h) => h.roomCode === state.roomCode);
          const entry = {
            roomCode: state.roomCode,
            roomName: state.roomName || state.roomCode,
            role: state.role,
            joinedAt: Date.now(),
          };
          if (existing >= 0) {
            history[existing] = entry;
          } else {
            history.unshift(entry);
          }
          // Keep last 20 entries
          localStorage.setItem('roomHistory', JSON.stringify(history.slice(0, 20)));
        } catch {}
      }
      // Clear wall tool globals
      window.__fogBrushMode = null;
      window.__fogBrushSize = 1;
      window.__wallMode = null;
      // Preserve auth state when leaving a room
      return {
        ...initialState,
        authToken: state.authToken,
        userId: state.userId,
        userEmail: state.userEmail,
        userName: state.userName,
      };
    }),

  // Reset
  reset: () => set(initialState),
}));

export default useGameStore;
