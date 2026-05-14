'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AGENTS, AGENT_LIST } from '@/lib/agents'
import { CANVAS_W, CANVAS_H, ROOMS, CORRIDORS } from '@/lib/rooms'
import { toIso, FLOOR_Y_SCALE, ISO_ORIGIN_Y, WALL_H } from '@/lib/iso'
import { SpriteCharacter } from './SpriteCharacter'
import { BaseLayout } from './BaseLayout'
import { useEcosystem } from './EcosystemProvider'
import type { AgentId, AgentStatus } from '@/lib/types'

// ──────────────────────────────────────────────────────────────
// Deterministic background data — dense living galaxy
// ──────────────────────────────────────────────────────────────

// Pseudo-random with seed so everything is SSR-stable
const rand = (n: number) => {
  const x = Math.sin(n * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

// Far star layer — tiny, dim, deep background
const STARS_FAR = Array.from({ length: 380 }, (_, i) => ({
  left: rand(i + 1) * 100,
  top: rand(i + 101) * 100,
  size: rand(i + 201) < 0.92 ? 0.7 : 1.2,
  opacity: 0.18 + rand(i + 301) * 0.32,
}))

// Mid star layer — slow drift
const STARS_MID = Array.from({ length: 180 }, (_, i) => ({
  left: rand(i + 1001) * 100,
  top: rand(i + 1101) * 100,
  size: rand(i + 1201) < 0.85 ? 1.1 : 1.7,
  opacity: 0.4 + rand(i + 1301) * 0.4,
  driftDur: 32 + rand(i + 1401) * 38,
  driftDelay: rand(i + 1501) * 10,
  driftX: 3 + rand(i + 1601) * 5,
}))

// Near star layer — bright, twinkling
const STARS_NEAR = Array.from({ length: 90 }, (_, i) => ({
  left: rand(i + 2001) * 100,
  top: rand(i + 2101) * 100,
  size: rand(i + 2201) < 0.6 ? 1.9 : 2.6,
  opacity: 0.55 + rand(i + 2301) * 0.4,
  hue: i % 7 === 0 ? 'rgba(180,200,255,' : i % 9 === 0 ? 'rgba(255,210,180,' : 'rgba(255,255,255,',
  twinkleDur: 2.0 + rand(i + 2401) * 4,
  twinkleDelay: rand(i + 2501) * 5,
}))

// Stardust — drifting glitter
const STARDUST = Array.from({ length: 80 }, (_, i) => ({
  left: rand(i + 3001) * 100,
  top: rand(i + 3101) * 100,
  size: rand(i + 3201) < 0.7 ? 0.7 : 1.4,
  duration: 14 + rand(i + 3301) * 14,
  delay: rand(i + 3401) * 8,
  xDrift: [
    0,
    (rand(i + 3501) - 0.5) * 24,
    (rand(i + 3601) - 0.5) * 18,
    (rand(i + 3701) - 0.5) * 22,
    0,
  ],
  yDrift: [
    0,
    -(rand(i + 3801) * 26 + 6),
    -(rand(i + 3901) * 18 + 4),
    -(rand(i + 4001) * 22 + 6),
    0,
  ],
}))

// Nebula clouds — massive, vibrant, room-blending
const NEBULAS = [
  // Magenta/purple covering upper-left and bleeding into Red + Ciel
  { color: 'rgba(180,60,210,0.30)',  top: '-10%',  left: '-12%', w: 980, h: 780, dur: 36, delay: 0,   blur: 90 },
  // Deep blue/indigo top-right, bleeds into Na'vi and Tempest
  { color: 'rgba(70,90,230,0.28)',   top: '-15%',  right: '-10%', w: 880, h: 720, dur: 42, delay: 5,   blur: 95 },
  // Hot pink mid-right, behind Tempest
  { color: 'rgba(255,90,180,0.22)',  top: '30%',   right: '-8%',  w: 720, h: 620, dur: 30, delay: 9,   blur: 80 },
  // Violet bottom-left, behind Red & Skye
  { color: 'rgba(140,40,220,0.28)',  bottom: '-12%',left: '-10%', w: 820, h: 700, dur: 38, delay: 3,   blur: 85 },
  // Pink/red bottom-right, behind Skye/Tempest
  { color: 'rgba(230,70,150,0.24)',  bottom: '-8%',right: '-12%', w: 760, h: 660, dur: 34, delay: 7,   blur: 88 },
  // Deep purple core covering Ciel
  { color: 'rgba(100,40,190,0.22)',  top: '32%',   left: '32%',   w: 560, h: 520, dur: 44, delay: 11,  blur: 100 },
  // Smaller saturated accents
  { color: 'rgba(255,80,200,0.14)',  top: '12%',   left: '38%',   w: 360, h: 320, dur: 28, delay: 4,   blur: 60 },
  { color: 'rgba(80,140,255,0.16)',  top: '60%',   left: '22%',   w: 380, h: 340, dur: 32, delay: 6,   blur: 65 },
  { color: 'rgba(255,120,80,0.10)',  top: '8%',    left: '15%',   w: 280, h: 240, dur: 26, delay: 2,   blur: 50 },
]

// Cosmic dust lanes — long, soft, sweeping streaks
const DUST_LANES = [
  { top: '18%', left: '-5%', w: 720, h: 80,  rotate: -12, dur: 60, delay: 0,  color: 'rgba(200,150,255,0.08)' },
  { top: '55%', left: '5%',  w: 820, h: 70,  rotate:  18, dur: 70, delay: 8,  color: 'rgba(180,200,255,0.07)' },
  { top: '82%', left: '-8%', w: 780, h: 60,  rotate: -8,  dur: 80, delay: 14, color: 'rgba(255,180,220,0.06)' },
]

// 3-body system stars — orbital partners
const TRI_STARS = [
  { angle: 0,   color: '#C8E4FF', glow: 'rgba(200,228,255,0.95)', size: 9 },
  { angle: 120, color: '#FFB070', glow: 'rgba(255,176,112,0.95)', size: 7.5 },
  { angle: 240, color: '#FFE08A', glow: 'rgba(255,224,138,0.95)', size: 8 },
]

// Distant lone stars — extra deep specs of brightness
const BRIGHT_PINPOINTS = Array.from({ length: 12 }, (_, i) => ({
  left: rand(i + 5001) * 100,
  top: rand(i + 5101) * 100,
  hue: i % 3 === 0 ? '#FFC58A' : i % 3 === 1 ? '#A8D0FF' : '#FFFFFF',
  pulseDur: 3 + rand(i + 5201) * 4,
  pulseDelay: rand(i + 5301) * 5,
}))

// ──────────────────────────────────────────────────────────────

export function EcosystemCanvas() {
  const { agentStatus, activeAgents } = useEcosystem()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <div className="relative flex items-center justify-center w-full h-full overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 35% 45%, #0a0820 0%, #060418 35%, #03020f 70%, #010008 100%)',
      }}
    >
      {/* HUD grid overlay (subtle) */}
      <div
        className="absolute inset-0 pointer-events-none nx-grid"
        style={{ opacity: 0.5, mixBlendMode: 'screen' }}
      />

      {/* Canvas-wide sweep scan line (every 15s) */}
      <div
        className="absolute left-0 right-0 pointer-events-none z-30"
        style={{
          height: '120px',
          background:
            'linear-gradient(to bottom, transparent 0%, rgba(0,212,255,0.10) 45%, rgba(0,212,255,0.18) 50%, rgba(0,212,255,0.10) 55%, transparent 100%)',
          mixBlendMode: 'screen',
          animation: 'nx-canvas-sweep 15s ease-in-out infinite',
        }}
      />

      {/* ──────────── DEEP GALAXY BACKGROUND ──────────── */}

      {/* Nebula clouds — huge, colorful, screen-blended */}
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
            opacity: [0.6, 1, 0.75, 1, 0.6],
            scale: [1, 1.08, 1.03, 1.1, 1],
          }}
          transition={{ duration: n.dur, repeat: Infinity, ease: 'easeInOut', delay: n.delay }}
        />
      ))}

      {/* Cosmic dust lanes — long sweeping streaks */}
      {mounted && DUST_LANES.map((d, i) => (
        <motion.div
          key={`lane-${i}`}
          className="absolute pointer-events-none"
          style={{
            top: d.top, left: d.left,
            width: d.w, height: d.h,
            background: `linear-gradient(90deg, transparent 0%, ${d.color} 30%, ${d.color} 70%, transparent 100%)`,
            filter: 'blur(20px)',
            transform: `rotate(${d.rotate}deg)`,
            mixBlendMode: 'screen',
          }}
          animate={{ opacity: [0.5, 1, 0.5], x: [-30, 30, -30] }}
          transition={{ duration: d.dur, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
        />
      ))}

      {/* Far star layer — static parallax */}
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

      {/* Mid star layer — slow drift */}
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

      {/* Near star layer — twinkling, occasional colored */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARS_NEAR.map((s, i) => (
            <motion.div key={`sn-${i}`} className="absolute rounded-full"
              style={{
                width: s.size, height: s.size,
                left: `${s.left}%`, top: `${s.top}%`,
                background: s.hue + '1)',
                boxShadow: `0 0 4px ${s.hue}0.85), 0 0 10px ${s.hue}0.45), 0 0 18px ${s.hue}0.2)`,
              }}
              animate={{ opacity: [s.opacity * 0.4, s.opacity, s.opacity * 0.4] }}
              transition={{ duration: s.twinkleDur, repeat: Infinity, ease: 'easeInOut', delay: s.twinkleDelay }}
            />
          ))}
        </div>
      )}

      {/* Bright distant pinpoints — extra sparkle */}
      {mounted && BRIGHT_PINPOINTS.map((p, i) => (
        <motion.div key={`bp-${i}`}
          className="absolute pointer-events-none"
          style={{
            left: `${p.left}%`, top: `${p.top}%`,
            width: 3, height: 3,
            borderRadius: '50%',
            background: p.hue,
            boxShadow: `0 0 6px ${p.hue}, 0 0 14px ${p.hue}, 0 0 28px ${p.hue}80`,
          }}
          animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.4, 0.8] }}
          transition={{ duration: p.pulseDur, repeat: Infinity, ease: 'easeInOut', delay: p.pulseDelay }}
        />
      ))}

      {/* The 3-body system — prominent in top-right corner */}
      {mounted && <TriStarSystem top="6%" right="6%" size={130} duration={48} />}

      {/* Stardust drifting */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {STARDUST.map((d, i) => (
            <motion.div key={`sd-${i}`} className="absolute rounded-full bg-white"
              style={{ width: d.size, height: d.size, left: `${d.left}%`, top: `${d.top}%`, opacity: 0.3 }}
              animate={{ x: d.xDrift, y: d.yDrift, opacity: [0.15, 0.55, 0.3, 0.55, 0.15] }}
              transition={{ duration: d.duration, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
            />
          ))}
        </div>
      )}

      {/* Light sweep across station */}
      {mounted && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(120deg, transparent 30%, rgba(180,200,255,0.05) 50%, transparent 70%)',
            mixBlendMode: 'screen',
          }}
          animate={{ x: ['-30%', '30%', '-30%'] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* ──────────── FACILITY (SPACE STATION) ──────────── */}

      <div className="relative shrink-0 nx-station-stage" style={{ width: CANVAS_W, height: CANVAS_H }}>
        <BaseLayout agentStatus={agentStatus} />

        {/* HUD overlay layer (above base, below sprites) */}
        <HUDOverlay agentStatus={agentStatus} activeAgents={activeAgents} />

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

        {/* Floating name tags */}
        {AGENT_LIST.map(agent => {
          const status = agentStatus[agent.id]
          const op = status === 'sleeping' ? 0.4 : 1
          return <NameTag key={`tag-${agent.id}`} agent={agent} opacity={op} />
        })}

        {/* Room status badges (above HUD brackets) */}
        <RoomStatusBadges agentStatus={agentStatus} />
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
// 3-body star system (3 stars in rigid orbital rotation, with
// elliptical wobble for a more gravitational feel)
// ──────────────────────────────────────────────────────────────
function TriStarSystem({
  top, left, right, size, duration,
}: {
  top?: string; left?: string; right?: string
  size: number; duration: number
}) {
  const orbitRadius = size * 0.38

  return (
    <div
      className="absolute pointer-events-none"
      style={{ top, left, right, width: size, height: size }}
    >
      {/* Background glow halo for the whole system */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,220,180,0.10) 0%, rgba(180,200,255,0.05) 40%, transparent 70%)',
          filter: 'blur(8px)',
        }}
        animate={{ opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration, repeat: Infinity, ease: 'linear' }}
        style={{ width: '100%', height: '100%', position: 'relative' }}
      >
        {/* Subtle orbit guide rings — chaotic feel */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          width: orbitRadius * 2, height: orbitRadius * 2,
          marginTop: -orbitRadius, marginLeft: -orbitRadius,
          borderRadius: '50%',
          border: '1px dashed rgba(220,230,255,0.10)',
        }} />
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          width: orbitRadius * 1.55, height: orbitRadius * 1.55,
          marginTop: -orbitRadius * 0.775, marginLeft: -orbitRadius * 0.775,
          borderRadius: '50%',
          border: '1px dotted rgba(220,230,255,0.06)',
        }} />

        {TRI_STARS.map((s, i) => (
          <motion.div
            key={i}
            animate={{
              y: [0, -orbitRadius * 0.08, 0, orbitRadius * 0.08, 0],
            }}
            transition={{
              duration: duration / 3,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * (duration / 9),
            }}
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
              boxShadow: `0 0 8px ${s.glow}, 0 0 18px ${s.glow}, 0 0 36px ${s.glow}80, 0 0 80px ${s.glow}40`,
              transform: `rotate(${s.angle}deg) translateY(-${orbitRadius}px)`,
            }}
          />
        ))}
      </motion.div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
// HUD overlay — corner brackets, room status badges, Ciel ring,
// corridor energy pulses
// ──────────────────────────────────────────────────────────────
function roomBadge(status: AgentStatus): { label: string; color: string } {
  if (status === 'sleeping') return { label: 'STANDBY', color: 'rgba(150,170,190,0.7)' }
  if (status === 'thinking' || status === 'done') return { label: 'ACTIVE', color: '#0aff9d' }
  return { label: 'ONLINE', color: '#00d4ff' }
}

function HUDOverlay({
  agentStatus,
  activeAgents,
}: {
  agentStatus: Record<AgentId, AgentStatus>
  activeAgents: AgentId[]
}) {
  return (
    <svg
      width={CANVAS_W}
      height={CANVAS_H}
      viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 6 }}
    >
      <defs>
        <filter id="hud-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Rectangular room HUD: corner brackets + thin glow border (projected floor coords) */}
      {(['navi', 'skye', 'red', 'tempest'] as AgentId[]).map(id => {
        const room = ROOMS[id]
        if (room.shape !== 'rect') return null
        const { x, y, w, h } = room
        const py = y * FLOOR_Y_SCALE + ISO_ORIGIN_Y
        const ph = h * FLOOR_Y_SCALE
        const color = AGENTS[id].color
        const status = agentStatus[id]
        const isActive = status !== 'sleeping'
        const opacity = isActive ? 0.9 : 0.35
        const bracketLen = 16

        return (
          <g key={`hud-${id}`} opacity={opacity} style={{ transition: 'opacity 0.6s' }}>
            {/* Thin glowing border around projected floor outline */}
            <rect
              x={x + 0.5}
              y={py + 0.5}
              width={w - 1}
              height={ph - 1}
              fill="none"
              stroke={color}
              strokeOpacity={isActive ? 0.5 : 0.2}
              strokeWidth={1}
              filter={isActive ? 'url(#hud-glow)' : undefined}
            />

            {/* Corner brackets (L-shapes) — projected Y */}
            {[
              // TL
              { d: `M ${x - 4} ${py + bracketLen} L ${x - 4} ${py - 4} L ${x + bracketLen} ${py - 4}` },
              // TR
              { d: `M ${x + w - bracketLen} ${py - 4} L ${x + w + 4} ${py - 4} L ${x + w + 4} ${py + bracketLen}` },
              // BL
              { d: `M ${x - 4} ${py + ph - bracketLen} L ${x - 4} ${py + ph + 4} L ${x + bracketLen} ${py + ph + 4}` },
              // BR
              { d: `M ${x + w - bracketLen} ${py + ph + 4} L ${x + w + 4} ${py + ph + 4} L ${x + w + 4} ${py + ph - bracketLen}` },
            ].map((b, i) => (
              <path
                key={i}
                d={b.d}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeLinecap="square"
                filter="url(#hud-glow)"
              />
            ))}
          </g>
        )
      })}

      {/* Ciel circle HUD: outer ring + tick marks + cardinal brackets */}
      {(() => {
        const room = ROOMS.ciel
        if (room.shape !== 'circle') return null
        const { cx, cy, r } = room
        const status = agentStatus.ciel
        const isActive = status !== 'sleeping'
        const opacity = isActive ? 1 : 0.4

        // Tick marks
        const ticks = []
        const tickCount = 36
        for (let i = 0; i < tickCount; i++) {
          const angle = (i / tickCount) * Math.PI * 2 - Math.PI / 2
          const isMajor = i % 9 === 0
          const inner = r + 8
          const outer = r + (isMajor ? 16 : 11)
          const x1 = cx + Math.cos(angle) * inner
          const y1 = cy + Math.sin(angle) * inner
          const x2 = cx + Math.cos(angle) * outer
          const y2 = cy + Math.sin(angle) * outer
          ticks.push(
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#00d4ff"
              strokeOpacity={isMajor ? 0.9 : 0.5}
              strokeWidth={isMajor ? 1.5 : 1}
            />
          )
        }

        return (
          <g opacity={opacity} style={{ transition: 'opacity 0.6s' }}>
            {/* Inner glow ring */}
            <circle
              cx={cx}
              cy={cy}
              r={r + 4}
              fill="none"
              stroke="#00d4ff"
              strokeOpacity={0.35}
              strokeWidth={1}
              filter="url(#hud-glow)"
            />
            {/* Rotating tick ring */}
            <g
              style={{
                transformOrigin: `${cx}px ${cy}px`,
                animation: 'nx-spin-slow 30s linear infinite',
              }}
            >
              {ticks}
              {/* Dashed outer ring */}
              <circle
                cx={cx}
                cy={cy}
                r={r + 22}
                fill="none"
                stroke="#00d4ff"
                strokeOpacity={0.4}
                strokeWidth={1}
                strokeDasharray="4 8"
                filter="url(#hud-glow)"
              />
            </g>
          </g>
        )
      })()}

      {/* Corridor energy pulses (projected to screen space) */}
      {CORRIDORS.map((c, i) => {
        const id = c.fromAgent
        const isFlowing = activeAgents.includes(id) && agentStatus[id] !== 'sleeping'
        if (!isFlowing) return null
        const { fromAgentSide: aRaw, toCielSide: bRaw } = c
        const a = toIso(aRaw.x, aRaw.y)
        const b = toIso(bRaw.x, bRaw.y)
        const animClass = c.axis === 'v'
          ? aRaw.y < bRaw.y ? 'nx-anim-dash-fwd' : 'nx-anim-dash-rev'
          : aRaw.x < bRaw.x ? 'nx-anim-dash-fwd' : 'nx-anim-dash-rev'
        return (
          <line
            key={`pulse-${i}`}
            x1={a.sx}
            y1={a.sy}
            x2={b.sx}
            y2={b.sy}
            stroke={c.color}
            strokeWidth={2}
            strokeOpacity={0.85}
            strokeDasharray="6 10"
            filter="url(#hud-glow)"
            style={{
              animation:
                animClass === 'nx-anim-dash-fwd'
                  ? 'nx-energy-dash 1s linear infinite'
                  : 'nx-energy-dash-rev 1s linear infinite',
            }}
          />
        )
      })}
    </svg>
  )
}

// ──────────────────────────────────────────────────────────────
// Status badges above rooms (HTML, so we can use easy font styling)
// ──────────────────────────────────────────────────────────────
function RoomStatusBadges({
  agentStatus,
}: {
  agentStatus: Record<AgentId, AgentStatus>
}) {
  // Badge positions above each room's back wall (projected screen coords)
  const naviWallTop = toIso(380, (ROOMS.navi as { y: number }).y).sy - WALL_H
  const skyeFloorBot = toIso(380, (ROOMS.skye as { y: number; h: number }).y + (ROOMS.skye as { h: number }).h).sy
  const redWallTop = toIso(110, (ROOMS.red as { y: number }).y).sy - WALL_H
  const tempestWallTop = toIso(650, (ROOMS.tempest as { y: number }).y).sy - WALL_H
  const cielWallTop = toIso(380, (ROOMS.ciel as { cy: number; r: number }).cy - (ROOMS.ciel as { r: number }).r).sy - WALL_H

  const badges: Array<{ id: AgentId; x: number; y: number }> = [
    { id: 'navi',    x: 380, y: naviWallTop - 8 },
    { id: 'skye',    x: 380, y: skyeFloorBot + 8 },
    { id: 'red',     x: 110, y: redWallTop - 8 },
    { id: 'tempest', x: 650, y: tempestWallTop - 8 },
    { id: 'ciel',    x: 380, y: cielWallTop - 8 },
  ]

  return (
    <>
      {badges.map(b => {
        const status = agentStatus[b.id]
        const { label, color } = roomBadge(status)
        return (
          <div
            key={`badge-${b.id}`}
            className="absolute nx-header text-[9px] pointer-events-none flex items-center gap-1.5 px-2 py-0.5"
            style={{
              left: b.x,
              top: b.y,
              transform: 'translate(-50%, -50%)',
              background: 'rgba(0,12,24,0.85)',
              border: `1px solid ${color}`,
              color,
              boxShadow: `0 0 8px ${color}50`,
              zIndex: 12,
              letterSpacing: '0.2em',
            }}
          >
            <span
              className="w-1 h-1 rounded-full nx-anim-pulse-dot"
              style={{ background: color, color }}
            />
            {label}
          </div>
        )
      })}
    </>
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
  const isCiel = agent.id === 'ciel'
  const offsetY = isCiel ? 32 : -32
  const transform = isCiel ? 'translate(-50%, 0)' : 'translate(-50%, -100%)'
  const { sx, sy } = toIso(agent.x, agent.y)

  return (
    <motion.div
      className="absolute pointer-events-none select-none"
      style={{
        left: sx,
        top: sy + offsetY,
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
