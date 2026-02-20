import { Group, Line } from 'react-konva';

export default function GridLayer({ gridSettings, width, height }) {
  if (!gridSettings || !gridSettings.visible) return null;

  const { cellSize, offsetX = 0, offsetY = 0, color } = gridSettings;
  if (!cellSize || cellSize <= 0) return null;

  const lines = [];

  // Vertical lines — from one cell before origin to one cell past width
  const startX = offsetX - cellSize;
  const endX = width + cellSize;
  for (let x = startX; x <= endX; x += cellSize) {
    lines.push(
      <Line
        key={`v-${x}`}
        points={[x, -cellSize, x, height + cellSize]}
        stroke={color}
        strokeWidth={1}
      />
    );
  }

  // Horizontal lines — from one cell before origin to one cell past height
  const startY = offsetY - cellSize;
  const endY = height + cellSize;
  for (let y = startY; y <= endY; y += cellSize) {
    lines.push(
      <Line
        key={`h-${y}`}
        points={[-cellSize, y, width + cellSize, y]}
        stroke={color}
        strokeWidth={1}
      />
    );
  }

  return (
    <Group listening={false}>
      {lines}
    </Group>
  );
}
