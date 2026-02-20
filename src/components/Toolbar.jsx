import { useState, useRef } from 'react';
import useGameStore from '../store/gameStore';
import { emitUploadMap, emitUpdateGrid, emitUpdateFog } from '../hooks/useSocket';

function SectionHeader({ title, expanded, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between py-2 text-left group"
    >
      <h3 className="font-display text-gold text-sm">{title}</h3>
      <span className="text-parchment-dark group-hover:text-gold transition-colors text-xs">
        {expanded ? '\u25B2' : '\u25BC'}
      </span>
    </button>
  );
}

function RangeControl({ label, value, min, max, step, onChange }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs">
        <span className="text-parchment-dark">{label}</span>
        <span className="text-parchment-light font-mono">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-gold"
      />
    </div>
  );
}

function Toolbar({ socketRef }) {
  const role = useGameStore((state) => state.role);
  const roomCode = useGameStore((state) => state.roomCode);
  const gridSettings = useGameStore((state) => state.gridSettings);
  const fogOfWar = useGameStore((state) => state.fogOfWar);
  const setGridSettings = useGameStore((state) => state.setGridSettings);
  const setFogOfWar = useGameStore((state) => state.setFogOfWar);
  const openTokenEditor = useGameStore((state) => state.openTokenEditor);

  // Section collapse states
  const [mapExpanded, setMapExpanded] = useState(true);
  const [gridExpanded, setGridExpanded] = useState(true);
  const [fogExpanded, setFogExpanded] = useState(false);
  const [tokensExpanded, setTokensExpanded] = useState(true);

  // Grid editing state (local copy to avoid spamming store on every slider tick)
  const [localGrid, setLocalGrid] = useState({ ...gridSettings });
  const [gridColor, setGridColor] = useState('#ffffff');
  const [gridOpacity, setGridOpacity] = useState(0.3);

  // Fog brush mode and size
  const [brushMode, setBrushMode] = useState(null); // 'reveal' | 'hide' | null
  const [brushSize, setBrushSize] = useState(1); // 1, 2, 3, 5

  // File input ref
  const fileInputRef = useRef(null);

  // Uploading state
  const [uploading, setUploading] = useState(false);

  // Non-DM: just show room code
  if (role !== 'dm') {
    return (
      <div className="panel p-4 w-48 flex flex-col gap-2">
        <h3 className="font-display text-gold text-sm">Room</h3>
        <span className="font-mono text-parchment-light text-lg tracking-widest select-all">
          {roomCode}
        </span>
      </div>
    );
  }

  // --- Map Upload ---
  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file || !socketRef?.current) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('map', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Upload failed');

      const data = await res.json();
      emitUploadMap(socketRef.current, roomCode, data.url);
    } catch (err) {
      console.error('Map upload error:', err);
    } finally {
      setUploading(false);
      // Reset file input so the same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  // --- Grid Controls ---
  function handleApplyGrid() {
    if (!socketRef?.current) return;

    // Compose rgba color from hex + opacity
    const r = parseInt(gridColor.slice(1, 3), 16);
    const g = parseInt(gridColor.slice(3, 5), 16);
    const b = parseInt(gridColor.slice(5, 7), 16);
    const color = `rgba(${r},${g},${b},${gridOpacity})`;

    const settings = { ...localGrid, color };
    setGridSettings(settings);
    emitUpdateGrid(socketRef.current, roomCode, settings);
  }

  // --- Fog of War ---
  function handleToggleFog() {
    if (!socketRef?.current) return;

    const newFog = {
      ...fogOfWar,
      enabled: !fogOfWar.enabled,
    };
    setFogOfWar(newFog);
    emitUpdateFog(socketRef.current, roomCode, newFog);

    if (!newFog.enabled) {
      setBrushMode(null);
      window.__fogBrushMode = null;
      window.__fogBrushSize = 1;
    }
  }

  function handleSetBrushMode(mode) {
    setBrushMode(mode);
    window.__fogBrushMode = mode;
  }

  function handleSetBrushSize(size) {
    setBrushSize(size);
    window.__fogBrushSize = size;
  }

  function handleClearFog() {
    if (!socketRef?.current) return;

    const newFog = {
      ...fogOfWar,
      revealedCells: [],
    };
    setFogOfWar(newFog);
    emitUpdateFog(socketRef.current, roomCode, newFog);
  }

  return (
    <div className="panel w-64 h-full overflow-y-auto p-4 flex flex-col gap-1">
      {/* Room Code Header */}
      <div className="pb-3 mb-2 border-b border-parchment-dark/20">
        <h3 className="font-display text-gold text-xs uppercase tracking-wider mb-1">
          Room Code
        </h3>
        <span className="font-mono text-parchment-light text-lg tracking-widest select-all">
          {roomCode}
        </span>
      </div>

      {/* ===== Map Upload ===== */}
      <div className="border-b border-parchment-dark/20 pb-3">
        <SectionHeader
          title="Map Upload"
          expanded={mapExpanded}
          onToggle={() => setMapExpanded(!mapExpanded)}
        />
        {mapExpanded && (
          <div className="pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-primary w-full text-sm"
            >
              {uploading ? 'Uploading...' : 'Upload Map'}
            </button>
          </div>
        )}
      </div>

      {/* ===== Grid Controls ===== */}
      <div className="border-b border-parchment-dark/20 pb-3">
        <SectionHeader
          title="Grid Controls"
          expanded={gridExpanded}
          onToggle={() => setGridExpanded(!gridExpanded)}
        />
        {gridExpanded && (
          <div className="flex flex-col gap-3 pt-1">
            <RangeControl
              label="Cell Size"
              value={localGrid.cellSize}
              min={20}
              max={100}
              step={1}
              onChange={(v) => setLocalGrid((g) => ({ ...g, cellSize: v }))}
            />
            <RangeControl
              label="Offset X"
              value={localGrid.offsetX}
              min={-50}
              max={50}
              step={1}
              onChange={(v) => setLocalGrid((g) => ({ ...g, offsetX: v }))}
            />
            <RangeControl
              label="Offset Y"
              value={localGrid.offsetY}
              min={-50}
              max={50}
              step={1}
              onChange={(v) => setLocalGrid((g) => ({ ...g, offsetY: v }))}
            />

            {/* Color + Opacity */}
            <div className="flex items-center gap-2">
              <label className="text-parchment-dark text-xs">Color</label>
              <input
                type="color"
                value={gridColor}
                onChange={(e) => setGridColor(e.target.value)}
                className="w-8 h-8 border border-parchment-dark/30 rounded cursor-pointer p-0"
              />
              <div className="flex-1">
                <RangeControl
                  label="Opacity"
                  value={gridOpacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={setGridOpacity}
                />
              </div>
            </div>

            {/* Show Grid Toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={localGrid.visible}
                onChange={(e) => setLocalGrid((g) => ({ ...g, visible: e.target.checked }))}
                className="accent-gold w-4 h-4"
              />
              <span className="text-parchment text-sm">Show Grid</span>
            </label>

            <button onClick={handleApplyGrid} className="btn-primary w-full text-sm">
              Apply
            </button>
          </div>
        )}
      </div>

      {/* ===== Fog of War ===== */}
      <div className="border-b border-parchment-dark/20 pb-3">
        <SectionHeader
          title="Fog of War"
          expanded={fogExpanded}
          onToggle={() => setFogExpanded(!fogExpanded)}
        />
        {fogExpanded && (
          <div className="flex flex-col gap-3 pt-1">
            {/* Enable/Disable Toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={fogOfWar.enabled}
                onChange={handleToggleFog}
                className="accent-gold w-4 h-4"
              />
              <span className="text-parchment text-sm">
                {fogOfWar.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </label>

            {fogOfWar.enabled && (
              <>
                {/* Brush Mode */}
                <div className="flex flex-col gap-2">
                  <span className="text-parchment-dark text-xs uppercase tracking-wide">
                    Brush Mode
                  </span>
                  <div className="flex gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="fogBrush"
                        checked={brushMode === 'reveal'}
                        onChange={() => handleSetBrushMode('reveal')}
                        className="accent-gold"
                      />
                      <span className="text-parchment text-sm">Reveal</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="fogBrush"
                        checked={brushMode === 'hide'}
                        onChange={() => handleSetBrushMode('hide')}
                        className="accent-gold"
                      />
                      <span className="text-parchment text-sm">Hide</span>
                    </label>
                  </div>
                </div>

                {/* Brush Size */}
                <div className="flex flex-col gap-2">
                  <span className="text-parchment-dark text-xs uppercase tracking-wide">
                    Brush Size
                  </span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 5].map((size) => (
                      <button
                        key={size}
                        onClick={() => handleSetBrushSize(size)}
                        className={`flex-1 text-sm py-1.5 rounded border transition-colors ${
                          brushSize === size
                            ? 'bg-gold/20 border-gold text-gold font-semibold'
                            : 'bg-dark-bg border-parchment-dark/30 text-parchment hover:border-parchment'
                        }`}
                      >
                        {size}x{size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Instructions */}
                <p className="text-parchment-dark text-xs italic">
                  Click and drag on the map to paint fog.
                </p>

                {/* Clear All Fog */}
                <button
                  onClick={handleClearFog}
                  className="btn-secondary w-full text-sm text-hp-red border-hp-red/40 hover:border-hp-red hover:text-hp-red"
                >
                  Clear All Fog
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ===== Tokens ===== */}
      <div className="pb-3">
        <SectionHeader
          title="Tokens"
          expanded={tokensExpanded}
          onToggle={() => setTokensExpanded(!tokensExpanded)}
        />
        {tokensExpanded && (
          <div className="pt-1">
            <button
              onClick={() => openTokenEditor(null)}
              className="btn-primary w-full text-sm"
            >
              Add Token
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Toolbar;
