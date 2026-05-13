'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AGENTS, AGENT_LIST } from '@/lib/agents'
import { CANVAS_W, CANVAS_H } from '@/lib/rooms'
import { SpriteCharacter } from './SpriteCharacter'
import { BaseLayout } from './BaseLayout'
import { useEcosystem } from './EcosystemProvider'

// ──────────────────────────────────────────────────────────────
// Deterministic background data
// ──────────────────────────────────────────────────────────────

// Far star layer — static, tiny, dim
const STARS_FAR = Array.from({ length: 110 }, (_, i) => ({
  left: (i * 37 + 13) % 100,
  top:  (i * 53 +  7) % 100,
  size: (i * 17 + 3) % 7 === 0 ? 1.4 : 0.9,
  opacity: 0.28 + ((i * 3 + 1) % 5) * 0.1,
}))

// Mid star layer — slow horizontal drift
const STARS_MID = Array.from({ length: 60 }, (_, i) => ({
  left: (i * 41 + 19) % 100,
  top:  (i * 47 + 11) % 100,
  size: (i * 13 + 5) % 6 === 0 ? 1.8 : 1.3,
  opacity: 0.5 + ((i * 4 + 2) % 4) * 0.12,
  driftDur: 35 + (i % 5) * 8,
  driftDelay: (i % 11) * 1.4,
  driftX: 4 + (i % 4),
}))

// Near star layer — brighter with twinkle
const STARS_NEAR = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 43 + 23) % 100,
  top:  (i * 29 + 31) % 100,
  size: (i % 4 === 0) ? 2.4 : 1.9,
  opacity: 0.65 + (i % 3) * 0.1,
  twinkleDur: 2.5 + (i % 5) * 0.7,
  twinkleDelay: (i % 7) * 0.6,
}))

// Stardust — soft particles drifting through space
const STARDUST = Array.from({ length: 38 }, (_, i) => ({
  left: (i * 39 + 7) % 100,
  top:  (i * 31 + 13) % 100,
  size: i % 4 === 0 ? 1.5 : 0.9,
  duration: 16 + (i % 7) * 2.5,
  delay: (i * 0.5) % 5,
  xDrift: [
    0,
    (i % 2 === 0 ? 1 : -1) * (5 + i % 5),
    0,
    (i % 2 === 0 ? -1 : 1) * (4 + i % 4),
    0,
  ] as number[],
  yDrift: [
    0,
    -((i % 4) * 3 + 4),
    -((i % 5) * 2),
    -((i % 3) * 5 + 2),
    0,
  ] as number[],
}))

// Nebula clouds — vibrant colorful gradients
const NEBULAS = [
  { color: 'rgba(140,40,200,0.22)',  top: '8%',    left: '-8%',   w: 620, h: 500, dur: 26, delay: 0,   blur: 50 },
  { color: 'rgba(60,40,180,0.24)',   top: '-8%',   right: '8%',   w: 540, h: 420, dur: 30, delay: 4,   blur: 55 },
  { color: 'rgba(230,70,180,0.16)',  bottom: '4%', right: '-6%',  w: 520, h: 400, dur: 28, delay: 7,   blur: 48 },
  { color: 'rgba(40,90,210,0.18)',   bottom: '12%',left: '8%',    w: 480, h: 380, dur: 32, delay: 2,   blur: 52 },
  { color: 'rgba(90,30,160,0.20)',   top: '38%',   left: '36%',   w: 420, h: 420, dur: 35, delay: 9,   blur: 60 },
  { color: 'rgba(255,80,160,0.10)',  top: '55%',   right: '20%',  w: 320, h: 280, dur: 24, delay: 5,   blur: 40 },
]

// 3-body star definitions — 3 stars at 120° intervals
const TRI_STARS = [
  { angle: 0,   color: '#C8E4FF', glow: 'rgba(200,228,255,0.95)', size: 7 },   // blue-white
  { angle: 120, color: '#FFB070', glow: 'rgba(255,176,112,0.95)', size: 6 },   // orange
  { angle: 240, color: '#FFE08A', glow: 'rgba(255,224,138,0.95)', size: 6.5 }, // yellow
]

// ──────────────────────────────────────────────────────────────
// Main canvas
// ──────────────────────────────────────────────────────────────

export function EcosystemCanvas() {
  const { agentStatus } = useEcosystem()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <div className="relative flex items-center justify-center w-full h-full overflow-hidden">

      {/* ──────────── BACKGROUND: LIVING GALAXY ──────────── */}

      {/* Nebula clouds (deep, colorful, slow-drifting) */}
      {mounted && NEBULAS.map((n, i) => (
        <motion.div
          key={`neb-${i}`}
          className="absolute pointer-events-none rounded-full"
          style={{
            width: n.w,
            height: n.h,
            background: `radial-gradient(ellipse, ${n.color} 0%, transparent 65%)`,
            top: 'top' in n ? n.top : undefined,
            left: 'left' in n ? n.left : undefined,
            right: 'right' in n ? n.right : undefined,
            bottom: 'bottom' in n ? n.bottom : undefined,
            filter: `blur(${n.blur}px)`,
            mixBlendMode: 'screen',
          }}
          animate={{
            opacity: [0.55, 1, 0.7, 1, 0.55],
            scale: [1, 1.08, 1.04, 1.1, 1],
          }}
          transition={{ duration: n.dur, repeat: Infinity, ease: 'easeInOut', delay: n.delay }}
        />
      ))}

      {/* Far star layer (static parallax background) */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARS_FAR.map((s, i) => (
            <div key={`sf-${i}`} className="absolute rounded-full bg-white"
              style={{
                width: s.size, height: s.size,
                left: `${s.left}%`, top: `${s.top}%`,
                opacity: s.opacity,
              }}
            />
          ))}
        </div>
      )}

      {/* Mid star layer (slow drift) */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARS_MID.map((s, i) => (
            <motion.div key={`sm-${i}`} className="absolute rounded-full bg-white"
              style={{
                width: s.size, height: s.size,
                left: `${s.left}%`, top: `${s.top}%`,
                opacity: s.opacity,
              }}
              animate={{ x: [-s.driftX, s.driftX, -s.driftX] }}
              transition={{ duration: s.driftDur, repeat: Infinity, ease: 'easeInOut', delay: s.driftDelay }}
            />
          ))}
        </div>
      )}

      {/* Near star layer (twinkling, brightest) */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARS_NEAR.map((s, i) => (
            <motion.div key={`sn-${i}`} className="absolute rounded-full"
              style={{
                width: s.size, height: s.size,
                left: `${s.left}%`, top: `${s.top}%`,
                background: 'white',
                boxShadow: '0 0 5px rgba(255,255,255,0.7), 0 0 10px rgba(180,200,255,0.4)',
              }}
              animate={{ opacity: [s.opacity * 0.5, s.opacity, s.opacity * 0.5] }}
              transition={{ duration: s.twinkleDur, repeat: Infinity, ease: 'easeInOut', delay: s.twinkleDelay }}
            />
          ))}
        </div>
      )}

      {/* 3-body rotating star systems */}
      {mounted && (
        <>
          <TriStarSystem top="11%" right="9%"  size={90}  duration={50} />
          <TriStarSystem top="68%" left="6%"   size={70}  duration={70} reverse />
        </>
      )}

      {/* Stardust drifting through space */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARDUST.map((d, i) => (
            <motion.div key={`sd-${i}`} className="absolute rounded-full bg-white"
              style={{ width: d.size, height: d.size, left: `${d.left}%`, top: `${d.top}%`, opacity: 0.25 }}
              animate={{ x: d.xDrift, y: d.yDrift, opacity: [0.15, 0.45, 0.25, 0.5, 0.15] }}
              transition={{ duration: d.duration, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
            />
          ))}
        </div>
      )}

      {/* Subtle moving "starlight" sweep across the station — fakes the rotating stars' light */}
      {mounted && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(120deg, transparent 30%, rgba(180,200,255,0.04) 50%, transparent 70%)',
            mixBlendMode: 'screen',
          }}
          animate={{ x: ['-30%', '30%', '-30%'] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* ──────────── FACILITY (SPACE STATION) ──────────── */}

      <div className="relative shrink-0" style={{ width: CANVAS_W, height: CANVAS_H }}>
        <BaseLayout agentStatus={agentStatus} />

        {/* Sprite characters layer */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 10 }}>
          {AGENT_LIST.map(agent => (
            <SpriteCharacter
              key={agent.id}
              agent={agent}
              status={agentStatus[agent.id]}
              isCiel={agent.id === 'ciel'}
            />
          ))}
        </div>

        {/* Floating name tags — small, above each agent */}
        {AGENT_LIST.map(agent => {
          const status = agentStatus[agent.id]
          const op = status === 'sleeping' ? 0.4 : 1
          return <NameTag key={`tag-${agent.id}`} agent={agent} opacity={op} />
        })}
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
// 3-body star system (3 stars in rigid orbital rotation)
// ──────────────────────────────────────────────────────────────
function TriStarSystem({
  top, left, right, size, duration, reverse,
}: {
  top?: string; left?: string; right?: string
  size: number; duration: number; reverse?: boolean
}) {
  const orbitRadius = size * 0.4

  return (
    <div
      className="absolute pointer-events-none"
      style={{ top, left, right, width: size, height: size }}
    >
      <motion.div
        animate={{ rotate: reverse ? -360 : 360 }}
        transition={{ duration, repeat: Infinity, ease: 'linear' }}
        style={{ width: '100%', height: '100%', position: 'relative' }}
      >
        {/* Subtle orbit guide ring */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          width: orbitRadius * 2, height: orbitRadius * 2,
          marginTop: -orbitRadius, marginLeft: -orbitRadius,
          borderRadius: '50%',
          border: '1px dashed rgba(200,220,255,0.07)',
        }} />

        {TRI_STARS.map((s, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: s.size,
              height: s.size,
              marginTop: -s.size / 2,
              marginLeft: -s.size / 2,
              borderRadius: '50%',
              background: s.color,
              boxShadow: `0 0 8px ${s.glow}, 0 0 18px ${s.glow}, 0 0 36px ${s.glow}80, 0 0 72px ${s.glow}40`,
              transform: `rotate(${s.angle}deg) translateY(-${orbitRadius}px)`,
            }}
          />
        ))}
      </motion.div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
// Floating name tag above each agent
// ──────────────────────────────────────────────────────────────
function NameTag({
  agent,
  opacity,
}: {
  agent: typeof AGENTS[keyof typeof AGENTS]
  opacity: number
}) {
  // For Ciel, place tag below the sprite (the holographic spire is above)
  const isCiel = agent.id === 'ciel'
  const offsetY = isCiel ? 32 : -32
  const transform = isCiel ? 'translate(-50%, 0)' : 'translate(-50%, -100%)'

  return (
    <motion.div
      className="absolute pointer-events-none select-none"
      style={{
        left: agent.x,
        top: agent.y + offsetY,
        transform,
        zIndex: 11,
      }}
      animate={{ opacity }}
      transition={{ duration: 0.5 }}
    >
      <div
        className="text-[10px] font-semibold tracking-widest uppercase whitespace-nowrap"
        style={{
          color: agent.color,
          textShadow: `0 0 6px ${agent.glowColor}`,
        }}
      >
        {agent.name}
      </div>
    </motion.div>
  )
}
