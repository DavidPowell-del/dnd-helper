import { Group, Rect } from 'react-konva';
import useGameStore from '../store/gameStore';
import { gridToPixel } from '../utils/grid';

export default function FogLayer({ gridSettings, width, height }) {
  const fogOfWar = useGameStore((state) => state.fogOfWar);
  const role = useGameStore((state) => state.role);

  if (!fogOfWar || !fogOfWar.enabled) return null;
  if (!gridSettings) return null;

  const { cellSize, offsetX = 0, offsetY = 0 } = gridSettings;
  if (!cellSize || cellSize <= 0) return null;

  // Build a set of revealed cell keys for fast lookup
  const revealedSet = new Set(
    (fogOfWar.revealedCells || []).map((cell) =>
      typeof cell === 'string' ? cell : `${cell.x},${cell.y}`
    )
  );

  // Determine grid dimensions from canvas size
  const cols = Math.ceil(width / cellSize) + 1;
  const rows = Math.ceil(height / cellSize) + 1;

  const fogFill =
    role === 'dm' ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.95)';

  const rects = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const key = `${col},${row}`;
      if (revealedSet.has(key)) continue;

      const { x, y } = gridToPixel(col, row, cellSize, offsetX, offsetY);
      rects.push(
        <Rect
          key={key}
          x={x}
          y={y}
          width={cellSize}
          height={cellSize}
          fill={fogFill}
        />
      );
    }
  }

  return (
    <Group listening={false}>
      {rects}
    </Group>
  );
}
