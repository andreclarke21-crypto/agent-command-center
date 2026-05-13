import type { AgentId } from './types'

export type Direction =
  | 'south' | 'north' | 'east' | 'west'
  | 'south-east' | 'south-west' | 'north-east' | 'north-west'

export const FRAME_COUNT = 8
export const FRAME_MS = 130  // ~7.7 fps

// Native sprite frame size (px) — confirmed 100×100 from PNG headers
export const SPRITE_NATIVE_SIZE = 100

// Display sizes — small enough to look like tiny workers inside large rooms
export const SPRITE_DISPLAY_SIZE = 36
export const CIEL_DISPLAY_SIZE = 44

// Sprite folder name and animation ID for each agent
export const SPRITE_CONFIG: Record<AgentId, { folder: string; animId: string }> = {
  ciel:    { folder: "Ciel",    animId: "Walking-4012514d" },
  navi:    { folder: "Na'vi",   animId: "Walking-f33d23ce" },
  skye:    { folder: "Skye",    animId: "Walking-b07b32c8" },
  tempest: { folder: "Tempest", animId: "Walking-768dad39" },
  red:     { folder: "Red",     animId: "Walking-36016b18" },
}

// Direction the character faces when walking out toward Ciel (toward doorway)
export const TASK_DIRECTION: Record<AgentId, Direction> = {
  ciel:    'south',
  navi:    'south',  // walks down to bottom-of-room doorway
  skye:    'north',  // walks up to top-of-room doorway
  tempest: 'west',   // walks left to left-of-room doorway
  red:     'east',   // walks right to right-of-room doorway
}

// Direction when returning to their room home
export const RETURN_DIRECTION: Record<AgentId, Direction> = {
  ciel:    'south',
  navi:    'north',
  skye:    'south',
  tempest: 'east',
  red:     'west',
}

export function getFrameUrl(agentId: AgentId, direction: Direction, frameIndex: number): string {
  const cfg = SPRITE_CONFIG[agentId]
  const frame = `frame_${String(frameIndex).padStart(3, '0')}.png`
  return `/sprites/states/${cfg.folder}/animations/${cfg.animId}/${direction}/${frame}`
}
