export function gridToPixel(gridX, gridY, cellSize, offsetX = 0, offsetY = 0) {
  return {
    x: gridX * cellSize + offsetX,
    y: gridY * cellSize + offsetY,
  };
}

export function pixelToGrid(pixelX, pixelY, cellSize, offsetX = 0, offsetY = 0) {
  return {
    x: Math.round((pixelX - offsetX) / cellSize),
    y: Math.round((pixelY - offsetY) / cellSize),
  };
}

export function snapToGrid(pixelX, pixelY, cellSize, offsetX = 0, offsetY = 0) {
  const grid = pixelToGrid(pixelX, pixelY, cellSize, offsetX, offsetY);
  return gridToPixel(grid.x, grid.y, cellSize, offsetX, offsetY);
}
