import { create } from 'zustand';

const initialState = {
  // Connection
  connected: false,
  roomCode: null,
  playerId: null,
  role: null, // 'dm' or 'player'

  // Room state
  roomName: '',
  mapImage: null,
  gridSettings: {
    cellSize: 40,
    offsetX: 0,
    offsetY: 0,
    visible: true,
    color: 'rgba(255,255,255,0.3)',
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

  // UI state
  selectedTokenId: null,
  characterPanelToken: null,
  showTokenEditor: false,
  editingToken: null,
};

const useGameStore = create((set) => ({
  ...initialState,

  // Connection actions
  setConnected: (connected) => set({ connected }),

  setRoomInfo: ({ roomCode, playerId, role, roomName }) =>
    set({ roomCode, playerId, role, roomName }),

  setRoomState: (roomState) =>
    set({
      ...(roomState.mapImage !== undefined && { mapImage: roomState.mapImage }),
      ...(roomState.gridSettings !== undefined && { gridSettings: roomState.gridSettings }),
      ...(roomState.fogOfWar !== undefined && { fogOfWar: roomState.fogOfWar }),
      ...(roomState.tokens !== undefined && { tokens: roomState.tokens }),
      ...(roomState.players !== undefined && { players: roomState.players }),
      ...(roomState.initiative !== undefined && { initiative: roomState.initiative }),
      ...(roomState.roomName !== undefined && { roomName: roomState.roomName }),
    }),

  // Map and grid actions
  setMapImage: (url) => set({ mapImage: url }),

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

  // UI actions
  setSelectedTokenId: (id) => set({ selectedTokenId: id }),

  openCharacterPanel: (tokenData) => set({ characterPanelToken: tokenData }),

  closeCharacterPanel: () => set({ characterPanelToken: null }),

  openTokenEditor: (token) =>
    set({ showTokenEditor: true, editingToken: token }),

  closeTokenEditor: () =>
    set({ showTokenEditor: false, editingToken: null }),

  // Reset
  reset: () => set(initialState),
}));

export default useGameStore;
