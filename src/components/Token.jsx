import { Group, Circle, Text, Ring, Image as KonvaImage } from 'react-konva';
import { useEffect, useState, useRef } from 'react';
import { gridToPixel, pixelToGrid } from '../utils/grid';

function Token({ token, gridSettings, isDraggable, onDragEnd, onDblClick, isActive, showRange, remainingSquares, maxSquares }) {
  const { cellSize, offsetX, offsetY } = gridSettings;
  const [spriteImage, setSpriteImage] = useState(null);

  // Calculate pixel position from grid position
  const pixelPos = gridToPixel(token.position.x, token.position.y, cellSize, offsetX, offsetY);

  // Visual size based on token size (1=Medium, 2=Large, etc.)
  const tokenPixelSize = token.size * cellSize;
  const radius = tokenPixelSize / 2;

  // Load sprite image when URL changes
  useEffect(() => {
    if (!token.sprite) {
      setSpriteImage(null);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = token.sprite;
    img.onload = () => setSpriteImage(img);
    img.onerror = () => setSpriteImage(null);

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [token.sprite]);

  // Handle drag end - snap to grid
  function handleDragEnd(e) {
    const pixelX = e.target.x();
    const pixelY = e.target.y();
    const gridPos = pixelToGrid(pixelX + radius, pixelY + radius, cellSize, offsetX, offsetY);

    // Snap the visual position immediately
    const snapped = gridToPixel(gridPos.x, gridPos.y, cellSize, offsetX, offsetY);
    e.target.x(snapped.x);
    e.target.y(snapped.y);

    if (onDragEnd) {
      onDragEnd(token.id, gridPos);
    }
  }

  // Clipping function for circular sprite
  function clipCircle(ctx) {
    ctx.arc(radius, radius, radius, 0, Math.PI * 2, false);
  }

  // Movement range radius in pixels
  const rangeRadius = showRange ? remainingSquares * cellSize : 0;

  return (
    <Group
      x={pixelPos.x}
      y={pixelPos.y}
      draggable={isDraggable}
      onDragEnd={handleDragEnd}
      onDblClick={() => onDblClick && onDblClick()}
      onDblTap={() => onDblClick && onDblClick()}
    >
      {/* Movement range circle */}
      {showRange && rangeRadius > 0 && (
        <Circle
          x={radius}
          y={radius}
          radius={rangeRadius + radius}
          fill="rgba(52, 152, 219, 0.08)"
          stroke="rgba(52, 152, 219, 0.4)"
          strokeWidth={1}
          dash={[6, 4]}
          listening={false}
        />
      )}

      {/* Active initiative glow ring */}
      {isActive && (
        <Ring
          x={radius}
          y={radius}
          innerRadius={radius + 2}
          outerRadius={radius + 6}
          fill="#f5a623"
          opacity={0.85}
        />
      )}

      {/* Token body */}
      {spriteImage ? (
        <Group clipFunc={clipCircle}>
          <KonvaImage
            image={spriteImage}
            x={0}
            y={0}
            width={tokenPixelSize}
            height={tokenPixelSize}
          />
        </Group>
      ) : (
        <Circle
          x={radius}
          y={radius}
          radius={radius}
          fill={token.color || '#e74c3c'}
        />
      )}

      {/* Border ring */}
      <Ring
        x={radius}
        y={radius}
        innerRadius={radius - 1}
        outerRadius={radius + 1}
        fill={isActive ? '#f5a623' : 'rgba(0,0,0,0.4)'}
      />

      {/* Name label below the token */}
      <Text
        x={0}
        y={tokenPixelSize + 4}
        width={tokenPixelSize}
        text={token.name || ''}
        fontSize={12}
        fill="white"
        align="center"
        listening={false}
      />

      {/* Movement remaining indicator during combat */}
      {showRange && (
        <Text
          x={0}
          y={tokenPixelSize + 18}
          width={tokenPixelSize}
          text={`${remainingSquares * (gridSettings.feetPerSquare || 5)}ft`}
          fontSize={10}
          fill={remainingSquares > 0 ? '#3498db' : '#e74c3c'}
          align="center"
          listening={false}
        />
      )}
    </Group>
  );
}

export default Token;
