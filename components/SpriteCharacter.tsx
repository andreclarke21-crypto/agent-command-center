'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { AgentConfig, AgentStatus } from '@/lib/types'
import {
  FRAME_COUNT,
  FRAME_MS,
  SPRITE_DISPLAY_SIZE,
  CIEL_DISPLAY_SIZE,
  TASK_DIRECTION,
  RETURN_DIRECTION,
  getFrameUrl,
  type Direction,
} from '@/lib/sprites'
import { HOME_POS, DOORWAY_POS, WANDER_BOUNDS } from '@/lib/rooms'
import { toIso, FLOOR_Y_SCALE } from '@/lib/iso'

interface SpriteCharacterProps {
  agent: AgentConfig
  status: AgentStatus
  isCiel?: boolean
}

function pickDirection(dx: number, dy: number): Direction {
  if (Math.abs(dy) >= Math.abs(dx)) return dy >= 0 ? 'south' : 'north'
  return dx >= 0 ? 'east' : 'west'
}

const SPEED_PX_S = 32  // walking speed in pixels per second

export function SpriteCharacter({ agent, status, isCiel = false }: SpriteCharacterProps) {
  const id = agent.id
  const displaySize = isCiel ? CIEL_DISPLAY_SIZE : SPRITE_DISPLAY_SIZE
  const home = HOME_POS[id]

  const [frameIndex, setFrameIndex] = useState(0)
  const [direction, setDirection] = useState<Direction>('south')
  const [wanderTarget, setWanderTarget] = useState<{ x: number; y: number }>(home)
  const [moveDuration, setMoveDuration] = useState(2.4)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const wanderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastPosRef = useRef<{ x: number; y: number }>(home)

  const isSleeping = status === 'sleeping'
  const isThinking = status === 'thinking'
  const isDone = status === 'done'
  const isIdle = status === 'idle'
  const isMoving = isThinking || isDone || isIdle

  // ── Frame cycling while moving ──
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (isMoving && !isSleeping) {
      intervalRef.current = setInterval(() => {
        setFrameIndex(prev => (prev + 1) % FRAME_COUNT)
      }, FRAME_MS)
    } else {
      setFrameIndex(0)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isMoving, isSleeping])

  // ── Idle wandering: pick edge targets so agents walk wall-to-wall ──
  useEffect(() => {
    if (wanderTimerRef.current) clearTimeout(wanderTimerRef.current)
    if (!isIdle) return

    const bounds = WANDER_BOUNDS[id]
    const pickNext = () => {
      const cur = lastPosRef.current
      const inset = 4
      let nx = cur.x
      let ny = cur.y
      // Try up to 5 picks to find a target reasonably far from current position
      for (let t = 0; t < 5; t++) {
        const edge = Math.floor(Math.random() * 4)
        if (edge === 0) {           // top edge
          nx = bounds.minX + Math.random() * (bounds.maxX - bounds.minX)
          ny = bounds.minY + inset
        } else if (edge === 1) {    // right edge
          nx = bounds.maxX - inset
          ny = bounds.minY + Math.random() * (bounds.maxY - bounds.minY)
        } else if (edge === 2) {    // bottom edge
          nx = bounds.minX + Math.random() * (bounds.maxX - bounds.minX)
          ny = bounds.maxY - inset
        } else {                    // left edge
          nx = bounds.minX + inset
          ny = bounds.minY + Math.random() * (bounds.maxY - bounds.minY)
        }
        if (Math.hypot(nx - cur.x, ny - cur.y) >= 28) break
      }

      const dx = nx - cur.x
      const dy = ny - cur.y
      const dist = Math.hypot(dx, dy)
      const dur = Math.max(1.0, Math.min(4.5, dist / SPEED_PX_S))
      lastPosRef.current = { x: nx, y: ny }
      setDirection(pickDirection(dx, dy))
      setMoveDuration(dur)
      setWanderTarget({ x: nx, y: ny })

      // Schedule next wander: travel time + a brief pause at the wall
      const pause = 350 + Math.random() * 700
      wanderTimerRef.current = setTimeout(pickNext, dur * 1000 + pause)
    }

    // small initial delay so agents don't all start at once
    wanderTimerRef.current = setTimeout(pickNext, 200 + Math.random() * 600)

    return () => {
      if (wanderTimerRef.current) clearTimeout(wanderTimerRef.current)
    }
  }, [isIdle, id])

  // ── Direction & lastPos updates for thinking / done / sleeping ──
  useEffect(() => {
    if (isThinking) {
      setDirection(TASK_DIRECTION[id] ?? 'south')
      lastPosRef.current = DOORWAY_POS[id]
      setMoveDuration(1.4)
    } else if (isDone) {
      setDirection(RETURN_DIRECTION[id] ?? 'south')
      lastPosRef.current = home
      setMoveDuration(1.4)
    } else if (isSleeping) {
      setDirection('south')
      lastPosRef.current = home
    }
  }, [isThinking, isDone, isSleeping, id, home])

  // ── Preload frames for the 4 cardinal directions ──
  useEffect(() => {
    const dirs: Direction[] = ['south', 'north', 'east', 'west']
    dirs.forEach(dir => {
      for (let f = 0; f < FRAME_COUNT; f++) {
        const img = new window.Image()
        img.src = getFrameUrl(id, dir, f)
      }
    })
  }, [id])

  const frameUrl = getFrameUrl(id, direction, frameIndex)

  // Project home pos to screen space for absolute positioning
  const { sx: homeScreenX, sy: homeScreenY } = toIso(home.x, home.y)

  // Motion deltas in screen space (Y compressed by FLOOR_Y_SCALE, X unchanged)
  const target: { x: number; y: number } = (() => {
    if (isSleeping) return { x: 0, y: 0 }
    if (isThinking) return {
      x: DOORWAY_POS[id].x - home.x,
      y: (DOORWAY_POS[id].y - home.y) * FLOOR_Y_SCALE,
    }
    if (isDone) return { x: 0, y: 0 }
    if (isIdle) return {
      x: wanderTarget.x - home.x,
      y: (wanderTarget.y - home.y) * FLOOR_Y_SCALE,
    }
    return { x: 0, y: 0 }
  })()

  const glowFilter = isSleeping
    ? 'none'
    : isCiel
    ? `drop-shadow(0 0 7px ${agent.color}) drop-shadow(0 0 14px ${agent.color}80)`
    : `drop-shadow(0 0 5px ${agent.color}) drop-shadow(0 0 10px ${agent.color}60)`

  return (
    <motion.div
      className="absolute select-none"
      style={{
        left: homeScreenX - displaySize / 2,
        top: homeScreenY - displaySize / 2,
        width: displaySize,
        height: displaySize,
        zIndex: 10 + Math.floor(homeScreenY),
      }}
      animate={{
        x: target.x,
        y: target.y,
        opacity: isSleeping ? 0.55 : 1,
      }}
      transition={{
        x: { type: 'tween', duration: moveDuration, ease: 'easeInOut' },
        y: { type: 'tween', duration: moveDuration, ease: 'easeInOut' },
        opacity: { duration: 0.6 },
      }}
    >
      {/* ── Ciel halo ── */}
      {isCiel && !isSleeping && (
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: displaySize + 38,
            height: displaySize + 38,
            top: -19,
            left: -19,
            background: 'radial-gradient(circle, rgba(135,206,235,0.32) 0%, transparent 65%)',
            zIndex: 0,
          }}
          animate={{ opacity: [0.55, 1, 0.55], scale: [1, 1.12, 1] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* ── Standard agent glow ── */}
      {!isSleeping && (
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: displaySize + 18,
            height: displaySize + 18,
            top: -9,
            left: -9,
            background: `radial-gradient(circle, ${agent.glowColor} 0%, transparent 70%)`,
            zIndex: 0,
          }}
          animate={{
            opacity: isThinking ? [0.55, 1, 0.55] : [0.25, 0.55, 0.25],
            scale: isThinking ? [1, 1.18, 1] : [1, 1.06, 1],
          }}
          transition={{ duration: isThinking ? 1.1 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* ── Drop shadow under the sprite ── */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: 3,
          left: '50%',
          transform: 'translateX(-50%)',
          width: displaySize * 0.55,
          height: displaySize * 0.13,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.25) 45%, transparent 75%)',
          zIndex: 1,
        }}
      />

      {/* ── Sprite image, wrapped for sleeping "breathing" ── */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 2 }}
        animate={isSleeping ? { scale: [1, 1.045, 1] } : { scale: 1 }}
        transition={
          isSleeping
            ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.4 }
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frameUrl}
          alt={agent.name}
          width={displaySize}
          height={displaySize}
          draggable={false}
          style={{
            imageRendering: 'pixelated',
            filter: glowFilter,
            transition: 'opacity 0.4s',
            display: 'block',
          }}
        />
      </motion.div>
    </motion.div>
  )
}
