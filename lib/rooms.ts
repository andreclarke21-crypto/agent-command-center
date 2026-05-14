import type { AgentId } from './types'

export const CANVAS_W = 760
export const CANVAS_H = 640
export const WALL_SW = 14   // outer wall stroke for depth

// ──────────────────────────────────────────────────────────────
// Rooms — Ciel is a circle, the others are rectangles
// ──────────────────────────────────────────────────────────────

interface RectRoomDef {
  shape: 'rect'
  x: number; y: number; w: number; h: number
  wallColor: string
  wallHighlight: string  // lighter inner stroke for depth
  floorFill: string
  wallFill: string
  glowColor: string
  label: string
}

interface CircleRoomDef {
  shape: 'circle'
  cx: number; cy: number; r: number
  wallColor: string
  wallHighlight: string
  floorFill: string
  wallFill: string
  glowColor: string
  label: string
}

export type RoomDef = RectRoomDef | CircleRoomDef

export const ROOMS: Record<AgentId, RoomDef> = {
  ciel: {
    shape: 'circle',
    cx: 380, cy: 320, r: 130,
    wallColor: '#87CEEB',
    wallHighlight: '#BFE5F5',
    floorFill: 'rgba(135,206,235,0.14)',
    wallFill: 'rgba(18,30,46,0.95)',
    glowColor: 'rgba(135,206,235,0.45)',
    label: 'Command Center',
  },
  navi: {
    shape: 'rect',
    x: 260, y: 30, w: 240, h: 140,
    wallColor: '#A78BFA',
    wallHighlight: '#D6C8FA',
    floorFill: 'rgba(167,139,250,0.13)',
    wallFill: 'rgba(22,16,40,0.95)',
    glowColor: 'rgba(167,139,250,0.45)',
    label: 'Server Room',
  },
  skye: {
    shape: 'rect',
    x: 260, y: 470, w: 240, h: 140,
    wallColor: '#F59E0B',
    wallHighlight: '#FBCB6B',
    floorFill: 'rgba(245,158,11,0.13)',
    wallFill: 'rgba(36,24,8,0.95)',
    glowColor: 'rgba(245,158,11,0.45)',
    label: 'Workshop',
  },
  red: {
    shape: 'rect',
    x: 25, y: 220, w: 170, h: 200,
    wallColor: '#EF4444',
    wallHighlight: '#F78D8D',
    floorFill: 'rgba(239,68,68,0.13)',
    wallFill: 'rgba(32,10,12,0.95)',
    glowColor: 'rgba(239,68,68,0.45)',
    label: 'Security Hub',
  },
  tempest: {
    shape: 'rect',
    x: 565, y: 220, w: 170, h: 200,
    wallColor: '#E5E7EB',
    wallHighlight: '#FFFFFF',
    floorFill: 'rgba(229,231,235,0.09)',
    wallFill: 'rgba(20,22,30,0.95)',
    glowColor: 'rgba(229,231,235,0.32)',
    label: 'Library',
  },
}

// ──────────────────────────────────────────────────────────────
// Corridors — each connects one room to Ciel's center room
// ──────────────────────────────────────────────────────────────

export interface CorridorDef {
  x: number; y: number; w: number; h: number
  axis: 'v' | 'h'
  fromAgent: AgentId
  color: string
  /** Where energy flows TO (Ciel side) in canvas coords */
  toCielSide: { x: number; y: number }
  /** Where energy flows FROM (agent side) */
  fromAgentSide: { x: number; y: number }
}

// Corridors extend ~10px into each room to punch through walls.
// Ciel circle: cx=380, cy=320, r=130 → reaches the circle at:
//   top=190, bottom=450, left=250, right=510
export const CORRIDORS: CorridorDef[] = [
  // Na'vi (top) ↔ Ciel
  {
    x: 348, y: 160, w: 64, h: 50,
    axis: 'v',
    fromAgent: 'navi',
    color: '#A78BFA',
    fromAgentSide: { x: 380, y: 168 },
    toCielSide:    { x: 380, y: 202 },
  },
  // Ciel ↔ Skye (bottom)
  {
    x: 348, y: 440, w: 64, h: 50,
    axis: 'v',
    fromAgent: 'skye',
    color: '#F59E0B',
    fromAgentSide: { x: 380, y: 478 },
    toCielSide:    { x: 380, y: 446 },
  },
  // Red (left) ↔ Ciel
  {
    x: 184, y: 295, w: 76, h: 50,
    axis: 'h',
    fromAgent: 'red',
    color: '#EF4444',
    fromAgentSide: { x: 192, y: 320 },
    toCielSide:    { x: 252, y: 320 },
  },
  // Ciel ↔ Tempest (right)
  {
    x: 500, y: 295, w: 76, h: 50,
    axis: 'h',
    fromAgent: 'tempest',
    color: '#E5E7EB',
    fromAgentSide: { x: 568, y: 320 },
    toCielSide:    { x: 508, y: 320 },
  },
]

// ──────────────────────────────────────────────────────────────
// Agent positions — home, doorway, wander bounds, labels
// ──────────────────────────────────────────────────────────────

export const HOME_POS: Record<AgentId, { x: number; y: number }> = {
  ciel:    { x: 380, y: 380 },   // below the spire so the spire dominates the upper center
  navi:    { x: 380, y: 100 },
  skye:    { x: 380, y: 540 },
  red:     { x: 110, y: 320 },
  tempest: { x: 650, y: 320 },
}

export const DOORWAY_POS: Record<AgentId, { x: number; y: number }> = {
  ciel:    { x: 380, y: 380 },
  navi:    { x: 380, y: 165 },
  skye:    { x: 380, y: 475 },
  red:     { x: 195, y: 320 },
  tempest: { x: 568, y: 320 },
}

export const WANDER_BOUNDS: Record<AgentId, { minX: number; maxX: number; minY: number; maxY: number }> = {
  ciel:    { minX: 310, maxX: 450, minY: 330, maxY: 430 },  // around/below the spire
  navi:    { minX: 290, maxX: 470, minY: 55,  maxY: 155 },
  skye:    { minX: 290, maxX: 470, minY: 495, maxY: 595 },
  red:     { minX: 55,  maxX: 175, minY: 245, maxY: 405 },
  tempest: { minX: 595, maxX: 715, minY: 245, maxY: 405 },
}

export const LABEL_POS: Record<AgentId, { x: number; y: number; anchor: 'middle' | 'start' | 'end' }> = {
  ciel:    { x: 380, y: 430, anchor: 'middle' },  // inside circle, below orb center
  navi:    { x: 380, y: 60,  anchor: 'middle' },  // inside floor area (wall is above)
  skye:    { x: 380, y: 590, anchor: 'middle' },  // inside floor near bottom
  red:     { x: 110, y: 255, anchor: 'middle' },  // inside floor (wall ends at ~y=250 screen)
  tempest: { x: 650, y: 255, anchor: 'middle' },  // inside floor
}
