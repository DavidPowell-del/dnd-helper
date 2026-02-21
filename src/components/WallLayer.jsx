import { Line, Circle } from 'react-konva';
import { Group } from 'react-konva';
import useGameStore from '../store/gameStore';

export default function WallLayer({ pendingWallStart, scale }) {
  const walls = useGameStore((state) => state.walls);
  const role = useGameStore((state) => state.role);

  // Walls are invisible to players
  if (role !== 'dm') return null;

  const strokeWidth = Math.max(2, 3 / scale);

  return (
    <Group>
      {walls.map((wall) => (
        <Line
          key={wall.id}
          points={[wall.x1, wall.y1, wall.x2, wall.y2]}
          stroke="rgba(255, 80, 80, 0.6)"
          strokeWidth={strokeWidth}
          dash={[8 / scale, 6 / scale]}
          lineCap="round"
          listening={false}
        />
      ))}
      {/* Show pending wall start point */}
      {pendingWallStart && (
        <Circle
          x={pendingWallStart.x}
          y={pendingWallStart.y}
          radius={5 / scale}
          fill="rgba(255, 80, 80, 0.8)"
          listening={false}
        />
      )}
    </Group>
  );
}
