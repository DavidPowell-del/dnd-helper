import { Stage, Layer, Image as KonvaImage } from 'react-konva';
import { useRef, useEffect, useState, useCallback } from 'react';
import useGameStore from '../store/gameStore';
import { pixelToGrid } from '../utils/grid';
import { emitUpdateFog, emitUpdatePlacedMap, emitAddWall, emitRemoveWall } from '../hooks/useSocket';
import { findClosestWall } from '../utils/collision';
import GridLayer from './GridLayer';
import FogLayer from './FogLayer';
import TokenLayer from './TokenLayer';
import WallLayer from './WallLayer';

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;
const STAGE_BG = '#1a1a2e';

export default function MapCanvas({ socketRef }) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [loadedImages, setLoadedImages] = useState({}); // { [url]: HTMLImageElement }

  const placedMaps = useGameStore((state) => state.placedMaps);
  const updatePlacedMap = useGameStore((state) => state.updatePlacedMap);
  const gridSettings = useGameStore((state) => state.gridSettings);
  const fogOfWar = useGameStore((state) => state.fogOfWar);
  const role = useGameStore((state) => state.role);
  const roomCode = useGameStore((state) => state.roomCode);
  const setFogOfWar = useGameStore((state) => state.setFogOfWar);
  const walls = useGameStore((state) => state.walls);
  const addWall = useGameStore((state) => state.addWall);
  const removeWall = useGameStore((state) => state.removeWall);
  const [pendingWallStart, setPendingWallStart] = useState(null);
  const isPaintingRef = useRef(false);
  const isDraggingMapRef = useRef(false);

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

  // Load images for all placed maps
  useEffect(() => {
    const urls = [...new Set(placedMaps.map((m) => m.url))];
    for (const url of urls) {
      if (loadedImages[url]) continue;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      img.onload = () => {
        setLoadedImages((prev) => ({ ...prev, [url]: img }));
      };
    }
  }, [placedMaps, loadedImages]);

  // Compute map dimensions to fit stage
  const getMapDimensions = (img) => {
    if (!img) return { width: 0, height: 0 };
    const stageRatio = stageSize.width / stageSize.height;
    const imgRatio = img.width / img.height;
    if (imgRatio > stageRatio) {
      const width = stageSize.width;
      return { width, height: width / imgRatio };
    } else {
      const height = stageSize.height;
      return { width: height * imgRatio, height };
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
    if (e.target === stageRef.current && !isDraggingMapRef.current) {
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
    const wallMode = window.__wallMode;
    if (wallMode && role === 'dm') {
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const worldX = (pointer.x - position.x) / scale;
      const worldY = (pointer.y - position.y) / scale;

      if (wallMode === 'draw') {
        if (!pendingWallStart) {
          setPendingWallStart({ x: worldX, y: worldY });
        } else {
          const wall = {
            id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            x1: pendingWallStart.x,
            y1: pendingWallStart.y,
            x2: worldX,
            y2: worldY,
          };
          addWall(wall);
          if (socketRef?.current) {
            emitAddWall(socketRef.current, roomCode, wall);
          }
          setPendingWallStart(null);
        }
      } else if (wallMode === 'erase') {
        const closest = findClosestWall(worldX, worldY, walls, 15 / scale);
        if (closest) {
          removeWall(closest.id);
          if (socketRef?.current) {
            emitRemoveWall(socketRef.current, roomCode, closest.id);
          }
        }
      }
      return;
    }

    if (window.__fogBrushMode && role === 'dm' && fogOfWar.enabled) {
      const target = e.target;
      const stage = stageRef.current;
      if (target === stage || target.getParent()?.getParent() === stage) {
        isPaintingRef.current = true;
        paintFog(e);
      }
    }
  }, [role, fogOfWar.enabled, paintFog, pendingWallStart, walls, scale, position, roomCode, socketRef, addWall, removeWall]);

  const handleMouseMove = useCallback((e) => {
    if (isPaintingRef.current) {
      paintFog(e);
    }
  }, [paintFog]);

  const handleMouseUp = useCallback(() => {
    isPaintingRef.current = false;
  }, []);

  // Double-click on empty map space to recenter the view on that point
  const handleDblClick = useCallback((e) => {
    const stage = stageRef.current;
    if (!stage) return;

    // Only trigger if clicking on the stage background, not a token
    const target = e.target;
    if (target !== stage && target.getClassName() !== 'Image' && target.getClassName() !== 'Rect') return;
    // Don't recenter if clicking on a token group
    const parent = target.getParent();
    if (parent && parent !== stage && parent.getClassName() === 'Group' && parent.draggable()) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    // Calculate the world point that was clicked
    const worldX = (pointer.x - position.x) / scale;
    const worldY = (pointer.y - position.y) / scale;

    // Center the view on that world point
    setPosition({
      x: stageSize.width / 2 - worldX * scale,
      y: stageSize.height / 2 - worldY * scale,
    });
  }, [scale, position, stageSize]);

  // Disable stage dragging when fog brush or wall tool is active
  const isFogBrushActive = role === 'dm' && fogOfWar.enabled && !!window.__fogBrushMode;
  const isWallToolActive = role === 'dm' && !!window.__wallMode;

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
        draggable={!isFogBrushActive && !isWallToolActive}
        onWheel={handleWheel}
        onDragEnd={handleDragEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
        onDblClick={handleDblClick}
        onDblTap={handleDblClick}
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
          {placedMaps.map((m) => {
            const img = loadedImages[m.url];
            if (!img) return null;
            const baseDims = getMapDimensions(img);
            const mapScale = m.scale ?? 1;
            const mapRotation = m.rotation ?? 0;
            return (
              <KonvaImage
                key={m.id}
                image={img}
                x={m.position.x || 0}
                y={m.position.y || 0}
                width={baseDims.width}
                height={baseDims.height}
                scaleX={mapScale}
                scaleY={mapScale}
                rotation={mapRotation}
                offsetX={baseDims.width / 2}
                offsetY={baseDims.height / 2}
                draggable={role === 'dm' && !isFogBrushActive && !isWallToolActive}
                onDragStart={() => { isDraggingMapRef.current = true; }}
                onDragEnd={(e) => {
                  isDraggingMapRef.current = false;
                  const pos = { x: e.target.x(), y: e.target.y() };
                  updatePlacedMap(m.id, { position: pos });
                  if (socketRef?.current) {
                    emitUpdatePlacedMap(socketRef.current, roomCode, m.id, { position: pos });
                  }
                }}
              />
            );
          })}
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

        {/* Walls (DM only) */}
        <Layer>
          <WallLayer pendingWallStart={pendingWallStart} scale={scale} />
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
