// RimWorld-ish iso projection — gentle Y-axis compression, no horizontal skew
export const FLOOR_Y_SCALE = 0.7       // vertical compression (cos ~45°)
export const WALL_H = 60               // wall height in screen px above floor back edge
export const ISO_ORIGIN_Y = 96         // vertical shift to center rooms after compression

// SVG transform applied to all floor furniture groups
export const FLOOR_TRANSFORM = `matrix(1, 0, 0, ${FLOOR_Y_SCALE}, 0, ${ISO_ORIGIN_Y})`

/** Project logical floor coords → screen coords */
export function toIso(x: number, y: number): { sx: number; sy: number } {
  return { sx: x, sy: y * FLOOR_Y_SCALE + ISO_ORIGIN_Y }
}

/** Invert: screen coords → logical floor coords */
export function fromIso(sx: number, sy: number): { x: number; y: number } {
  return { x: sx, y: (sy - ISO_ORIGIN_Y) / FLOOR_Y_SCALE }
}

/** Screen Y of the top of the back wall for a given logical floor Y */
export function wallTopY(logicalFloorY: number): number {
  return logicalFloorY * FLOOR_Y_SCALE + ISO_ORIGIN_Y - WALL_H
}
