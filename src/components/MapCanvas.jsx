import { Stage, Layer, Image as KonvaImage } from 'react-konva';
import { useRef, useEffect, useState, useCallback } from 'react';
import useGameStore from '../store/gameStore';
import { pixelToGrid } from '../utils/grid';
import { emitUpdateFog } from '../hooks/useSocket';
import GridLayer from './GridLayer';
import FogLayer from './FogLayer';
import TokenLayer from './TokenLayer';

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;
const STAGE_BG = '#1a1a2e';

export default function MapCanvas({ socketRef }) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [mapImg, setMapImg] = useState(null);

  const mapImage = useGameStore((state) => state.mapImage);
  const gridSettings = useGameStore((state) => state.gridSettings);
  const fogOfWar = useGameStore((state) => state.fogOfWar);
  const role = useGameStore((state) => state.role);
  const roomCode = useGameStore((state) => state.roomCode);
  const setFogOfWar = useGameStore((state) => state.setFogOfWar);
  const isPaintingRef = useRef(false);

  // Measure container and resize Stage to fill it
  const updateSize = useCallback(() => {
    if (containerRef.current) {
      setStageSize({
        width: containerRef.current.offsetWidth,
        height: containerRef.current.offsetHeight,
      });
    }
  }, []);

  useEffect(() => {
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [updateSize]);

  // Load map image when URL changes
  useEffect(() => {
    if (!mapImage) {
      setMapImg(null);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = mapImage;
    img.onload = () => setMapImg(img);
    img.onerror = () => setMapImg(null);
  }, [mapImage]);

  // Compute scaled map dimensions that fit the stage while keeping aspect ratio
  const getMapDimensions = () => {
    if (!mapImg) return { width: 0, height: 0 };

    const stageRatio = stageSize.width / stageSize.height;
    const imgRatio = mapImg.width / mapImg.height;

    if (imgRatio > stageRatio) {
      // Image is wider — fit to width
      const width = stageSize.width;
      const height = width / imgRatio;
      return { width, height };
    } else {
      // Image is taller — fit to height
      const height = stageSize.height;
      const width = height * imgRatio;
      return { width, height };
    }
  };

  // Zoom toward mouse position on wheel
  const handleWheel = useCallback(
    (e) => {
      e.evt.preventDefault();

      const stage = stageRef.current;
      if (!stage) return;

      const oldScale = scale;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scaleBy = 1.08;
      const direction = e.evt.deltaY < 0 ? 1 : -1;
      const newScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, direction > 0 ? oldScale * scaleBy : oldScale / scaleBy)
      );

      // Adjust position so zoom targets the mouse pointer
      const mousePointTo = {
        x: (pointer.x - position.x) / oldScale,
        y: (pointer.y - position.y) / oldScale,
      };

      const newPos = {
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      };

      setScale(newScale);
      setPosition(newPos);
    },
    [scale, position]
  );

  const handleDragEnd = useCallback((e) => {
    // Only update position when the Stage itself is dragged (not child nodes)
    if (e.target === stageRef.current) {
      setPosition({ x: e.target.x(), y: e.target.y() });
    }
  }, []);

  // --- Fog brush painting ---
  const getCellsForBrush = useCallback((centerX, centerY) => {
    const brushSize = window.__fogBrushSize || 1;
    const half = Math.floor(brushSize / 2);
    const cells = [];
    for (let dx = -half; dx < brushSize - half; dx++) {
      for (let dy = -half; dy < brushSize - half; dy++) {
        cells.push({ x: centerX + dx, y: centerY + dy });
      }
    }
    return cells;
  }, []);

  const paintFog = useCallback((e) => {
    const brushMode = window.__fogBrushMode;
    if (!brushMode || role !== 'dm' || !fogOfWar.enabled) return;

    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const { cellSize, offsetX = 0, offsetY = 0 } = gridSettings;
    const worldX = (pointer.x - position.x) / scale;
    const worldY = (pointer.y - position.y) / scale;
    const gridPos = pixelToGrid(worldX, worldY, cellSize, offsetX, offsetY);

    const brushCells = getCellsForBrush(gridPos.x, gridPos.y);
    const currentRevealed = new Set(
      (fogOfWar.revealedCells || []).map((c) =>
        typeof c === 'string' ? c : `${c.x},${c.y}`
      )
    );

    let changed = false;
    for (const cell of brushCells) {
      const key = `${cell.x},${cell.y}`;
      if (brushMode === 'reveal' && !currentRevealed.has(key)) {
        currentRevealed.add(key);
        changed = true;
      } else if (brushMode === 'hide' && currentRevealed.has(key)) {
        currentRevealed.delete(key);
        changed = true;
      }
    }

    if (changed) {
      const newCells = Array.from(currentRevealed).map((k) => {
        const [x, y] = k.split(',').map(Number);
        return { x, y };
      });
      const newFog = { ...fogOfWar, revealedCells: newCells };
      setFogOfWar(newFog);
      if (socketRef?.current) {
        emitUpdateFog(socketRef.current, roomCode, newFog);
      }
    }
  }, [fogOfWar, gridSettings, role, scale, position, roomCode, socketRef, setFogOfWar, getCellsForBrush]);

  const handleMouseDown = useCallback((e) => {
    if (window.__fogBrushMode && role === 'dm' && fogOfWar.enabled) {
      // If clicking on the stage background (not a token), start painting
      const target = e.target;
      const stage = stageRef.current;
      if (target === stage || target.getParent()?.getParent() === stage) {
        isPaintingRef.current = true;
        paintFog(e);
      }
    }
  }, [role, fogOfWar.enabled, paintFog]);

  const handleMouseMove = useCallback((e) => {
    if (isPaintingRef.current) {
      paintFog(e);
    }
  }, [paintFog]);

  const handleMouseUp = useCallback(() => {
    isPaintingRef.current = false;
  }, []);

  const mapDims = getMapDimensions();

  // Disable stage dragging when fog brush is active
  const isFogBrushActive = role === 'dm' && fogOfWar.enabled && !!window.__fogBrushMode;

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden bg-dark-bg">
      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable={!isFogBrushActive}
        onWheel={handleWheel}
        onDragEnd={handleDragEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
      >
        {/* Map image layer (bottom) */}
        <Layer>
          <KonvaImage
            image={null}
            x={0}
            y={0}
            width={stageSize.width / scale}
            height={stageSize.height / scale}
            fill={STAGE_BG}
            listening={false}
          />
          {mapImg && (
            <KonvaImage
              image={mapImg}
              x={0}
              y={0}
              width={mapDims.width}
              height={mapDims.height}
              listening={false}
            />
          )}
        </Layer>

        {/* Grid overlay */}
        <Layer>
          <GridLayer
            gridSettings={gridSettings}
            width={stageSize.width / scale}
            height={stageSize.height / scale}
          />
        </Layer>

        {/* Tokens */}
        <Layer>
          <TokenLayer socketRef={socketRef} scale={scale} />
        </Layer>

        {/* Fog of war (top) */}
        <Layer>
          <FogLayer
            gridSettings={gridSettings}
            width={stageSize.width / scale}
            height={stageSize.height / scale}
          />
        </Layer>
      </Stage>
    </div>
  );
}
