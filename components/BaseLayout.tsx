'use client'

import { motion } from 'framer-motion'
import {
  ROOMS,
  CORRIDORS,
  CANVAS_W,
  CANVAS_H,
  LABEL_POS,
  type CorridorDef,
} from '@/lib/rooms'
import { FLOOR_TRANSFORM, FLOOR_Y_SCALE, ISO_ORIGIN_Y, WALL_H, toIso } from '@/lib/iso'
import type { AgentId, AgentStatus } from '@/lib/types'

interface BaseLayoutProps {
  agentStatus: Record<AgentId, AgentStatus>
}

type RoomDef_Any = (typeof ROOMS)[AgentId]

// ─────────────────────────────────────────────────────────────
// Deterministic data
// ─────────────────────────────────────────────────────────────

// Matrix characters
const MATRIX_CHARS = '01ﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾞｷﾝｴ'
const MATRIX_COLS = Array.from({ length: 18 }, (_, ci) => ({
  x: 282 + ci * 11,
  speed: 2.6 + (ci % 4) * 0.4,
  delay: (ci * 0.35) % 3.4,
  chars: Array.from({ length: 14 }, (_, ri) => ({
    char: MATRIX_CHARS[(ci * 13 + ri * 7 + 3) % MATRIX_CHARS.length],
    y: ri * 8,
    opacity: 0.12 + ((14 - ri) / 14) * 0.88,
  })),
}))

// Holographic network topology nodes (Na'vi)
const NAVI_NODES = [
  { x: 320, y: 75 }, { x: 360, y: 70 }, { x: 400, y: 80 }, { x: 440, y: 72 },
  { x: 340, y: 110 }, { x: 380, y: 100 }, { x: 420, y: 108 }, { x: 460, y: 115 },
  { x: 310, y: 135 }, { x: 350, y: 142 }, { x: 395, y: 135 }, { x: 435, y: 145 },
]
const NAVI_EDGES = [
  [0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 6], [3, 7],
  [4, 5], [5, 6], [6, 7], [4, 8], [5, 9], [6, 10], [7, 11],
  [8, 9], [9, 10], [10, 11],
]

// Tempest dust motes
const TEMPEST_DUST = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  startX: 580 + (i * 17 + 3) % 130,
  startY: 230 + (i * 13 + 7) % 175,
  size: (i % 4 === 0) ? 1.0 : (i % 3 === 0) ? 0.7 : 0.5,
  xDrift: [0, ((i % 2 === 0) ? 1 : -1) * (4 + i % 5), 0, ((i % 2 === 0) ? -1 : 1) * (3 + i % 3), 0] as number[],
  yDrift: [0, -((i % 4) * 2 + 3), -((i % 5) * 2 + 1), -((i % 3) * 2 + 4), 0] as number[],
  duration: 9 + (i % 5) * 1.4,
  delay: (i * 0.3) % 4,
  baseOpacity: 0.45 + (i % 3) * 0.18,
}))

const BOOK_COLORS = [
  'rgba(229,231,235,0.7)',
  'rgba(167,139,250,0.78)',
  'rgba(135,206,235,0.78)',
  'rgba(245,158,11,0.78)',
  'rgba(239,68,68,0.7)',
  'rgba(255,236,170,0.8)',
  'rgba(150,180,210,0.75)',
  'rgba(180,220,160,0.7)',
  'rgba(200,150,220,0.75)',
  'rgba(110,160,250,0.78)',
  'rgba(220,90,140,0.72)',
]
const bookColor = (seed: number) => BOOK_COLORS[Math.abs(seed) % BOOK_COLORS.length]

// Ceiling constellation stars (Tempest)
const TEMPEST_STARS = Array.from({ length: 38 }, (_, i) => ({
  x: 580 + ((i * 23 + 7) % 140),
  y: 235 + ((i * 19 + 11) % 35),
  size: i % 5 === 0 ? 1.5 : 0.9,
  twinkleDur: 2 + (i % 4) * 0.6,
  twinkleDelay: (i * 0.3) % 4,
}))
const TEMPEST_CONSTELLATION_LINES: [number, number][] = [
  [0, 3], [3, 7], [7, 9], [1, 4], [4, 8], [8, 11], [2, 5], [5, 10],
]

// Ciel orbiting holo-screens
const CIEL_HOLO_SCREENS = [
  { angle:   0, radius: 86, w: 26, h: 17, dur: 32, type: 'chart' as const, color: '#87CEEB' },
  { angle:  60, radius: 86, w: 24, h: 16, dur: 32, type: 'graph' as const, color: '#A8E2FF' },
  { angle: 120, radius: 86, w: 25, h: 16, dur: 32, type: 'orbit' as const, color: '#87CEEB' },
  { angle: 180, radius: 86, w: 26, h: 17, dur: 32, type: 'lines' as const, color: '#A8E2FF' },
  { angle: 240, radius: 86, w: 24, h: 16, dur: 32, type: 'matrix' as const, color: '#87CEEB' },
  { angle: 300, radius: 86, w: 25, h: 17, dur: 32, type: 'wave' as const, color: '#A8E2FF' },
]
const CIEL_PARTICLES = Array.from({ length: 24 }, (_, i) => ({
  angle: (i / 24) * 360,
  radius: 45 + (i % 4) * 6,
  duration: 11 + (i % 5) * 2,
  delay: (i * 0.4) % 4,
  size: i % 5 === 0 ? 1.6 : 1.1,
}))
const CIEL_DATA_STREAMS = Array.from({ length: 6 }, (_, i) => ({
  startAngle: (i / 6) * 360,
  duration: 4 + (i % 3) * 0.8,
  delay: i * 0.6,
}))

// Red hex grate floor
const RED_FLOOR_HEXES = (() => {
  const r = 4.4
  const colStep = 1.5 * r
  const rowStep = Math.sqrt(3) * r
  const out: Array<{ cx: number; cy: number; key: string }> = []
  for (let col = 0; col < 24; col++) {
    for (let row = 0; row < 28; row++) {
      const cx = 35 + col * colStep
      const cy = 225 + row * rowStep + (col % 2) * (rowStep / 2)
      if (cx >= 32 && cx <= 188 && cy >= 223 && cy <= 417) {
        out.push({ cx, cy, key: `${col}-${row}` })
      }
    }
  }
  return out
})()

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30)
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`
  }).join(' ')
}

// Red drone positions (corner-floating cameras)
const RED_DRONES = [
  { x: 52,  y: 252, hover: 1.2, delay: 0   },
  { x: 168, y: 252, hover: 1.0, delay: 0.6 },
  { x: 52,  y: 392, hover: 1.4, delay: 1.1 },
  { x: 168, y: 392, hover: 1.1, delay: 1.6 },
]

// Red monitor wall feeds (left wall, 6 stacked)
const RED_MONITOR_FEEDS = Array.from({ length: 6 }, (_, i) => ({
  y: 258 + i * 22,
  scanDur: 1.4 + (i % 3) * 0.4,
  flickerDur: 4 + (i % 4),
  delay: i * 0.3,
}))

// Skye CRT scanline rows
const SKYE_PIXEL_ART = [
  // 10×8 pixel art of a "ghost" sprite — drawn as a grid
  '..XXXXXX..',
  '.XXXXXXXX.',
  'XX.XXXX.XX',
  'XX.XXXX.XX',
  'XXXXXXXXXX',
  'XXXXXXXXXX',
  'XXXX..XXXX',
  'X.XX..XX.X',
]
// Heart pixel art
const SKYE_PIXEL_HEART = [
  '.XX..XX.',
  'XXXXXXXX',
  'XXXXXXXX',
  '.XXXXXX.',
  '..XXXX..',
  '...XX...',
]

// Oscilloscope waveform (Skye)
const SKYE_WAVE_POINTS = Array.from({ length: 30 }, (_, i) => ({
  x: 396 + i * 1.6,
  baseY: 540,
  amp: 3 + ((i % 6) === 0 ? 2.5 : (i % 3 === 0 ? 1.5 : 0.7)),
  phase: i * 0.5,
}))

// ─────────────────────────────────────────────────────────────
// CIEL — Circular Command Center (cx=380, cy=320, r=130)
// Starship bridge: huge central command orb, orbiting holo-screens,
// console arc, star chart floor, data streams
// ─────────────────────────────────────────────────────────────

function CielHoloScreen({ s, ti }: { s: typeof CIEL_HOLO_SCREENS[number]; ti: number }) {
  return (
    <g>
      <rect x={-s.w / 2} y={-s.h / 2} width={s.w} height={s.h} rx={1.5}
        fill="rgba(135,206,235,0.18)" stroke={s.color} strokeWidth={0.6} strokeOpacity={0.85} />
      <rect x={-s.w / 2 + 1} y={-s.h / 2 + 1} width={s.w - 2} height={s.h - 2} rx={0.8}
        fill="rgba(20,40,70,0.55)" />

      {s.type === 'chart' && (
        <>
          {[0.2, 0.45, 0.7].map((p, i) => (
            <motion.line key={i}
              x1={-s.w / 2 + 2} y1={-s.h / 2 + 2 + (s.h - 4) * p}
              x2={s.w / 2 - 2} y2={-s.h / 2 + 2 + (s.h - 4) * p}
              stroke={s.color} strokeWidth={0.4} strokeOpacity={0.5}
              animate={{ opacity: [0.3, 0.85, 0.3] }}
              transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: ti * 0.2 + i * 0.4 }}
            />
          ))}
          <motion.polyline
            points={Array.from({ length: 9 }, (_, i) => {
              const x = -s.w / 2 + 1.5 + i * ((s.w - 3) / 8)
              const y = ((i + ti) % 5) - 2
              return `${x},${y}`
            }).join(' ')}
            fill="none" stroke={s.color} strokeWidth={0.7}
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}
      {s.type === 'graph' && (
        <>
          {[0, 1, 2, 3].map(i => (
            <motion.rect key={i}
              x={-s.w / 2 + 2 + i * ((s.w - 6) / 4)}
              y={1}
              width={(s.w - 8) / 4 - 0.6}
              height={3 + (i % 3) * 1.5}
              fill={s.color} fillOpacity={0.7}
              animate={{ height: [3 + (i % 3) * 1.5, 6 + (i % 2) * 1.5, 3 + (i % 3) * 1.5] }}
              transition={{ duration: 1.6 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: ti * 0.3 + i * 0.2 }}
            />
          ))}
        </>
      )}
      {s.type === 'orbit' && (
        <>
          <circle cx={0} cy={0} r={4} fill="none" stroke={s.color} strokeOpacity={0.4} strokeWidth={0.4} />
          <circle cx={0} cy={0} r={2} fill="none" stroke={s.color} strokeOpacity={0.5} strokeWidth={0.4} />
          <circle cx={0} cy={0} r={1} fill={s.color} />
          <motion.circle r={0.6} fill={s.color}
            animate={{ cx: [4, 0, -4, 0, 4], cy: [0, -4, 0, 4, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          />
        </>
      )}
      {s.type === 'lines' && (
        <>
          {[0, 1, 2, 3, 4].map(i => (
            <motion.line key={i}
              x1={-s.w / 2 + 2}
              x2={s.w / 2 - 2 - (i % 3) * 2}
              y1={-s.h / 2 + 3 + i * 2}
              y2={-s.h / 2 + 3 + i * 2}
              stroke={s.color} strokeWidth={0.5}
              animate={{ opacity: [0.3, 0.95, 0.3] }}
              transition={{ duration: 1.4 + i * 0.2, repeat: Infinity, ease: 'easeInOut', delay: ti * 0.2 + i * 0.3 }}
            />
          ))}
        </>
      )}
      {s.type === 'matrix' && (
        <>
          {Array.from({ length: 3 }, (_, i) => (
            <motion.text key={i}
              x={-s.w / 2 + 3 + i * 7} y={2}
              fill={s.color} fillOpacity={0.85}
              fontSize="4" fontFamily="ui-monospace, monospace"
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.2 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: ti * 0.2 }}
            >
              {['01', '10', '11'][i]}
            </motion.text>
          ))}
        </>
      )}
      {s.type === 'wave' && (
        <motion.path
          d={`M ${-s.w / 2 + 2} 0 Q ${-s.w / 4} -3 0 0 T ${s.w / 4} 0 T ${s.w / 2 - 2} 0`}
          fill="none" stroke={s.color} strokeWidth={0.7}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: ti * 0.3 }}
        />
      )}

      {/* Power LED */}
      <circle cx={s.w / 2 - 2} cy={s.h / 2 - 1.5} r={0.5} fill="#16FF80" opacity={0.9} />
    </g>
  )
}

function CielCommandOrb() {
  return (
    <g>
      {/* Outer aura halos */}
      <motion.circle cx={380} cy={320} r={62}
        fill="url(#ciel-orb-aura)"
        animate={{ opacity: [0.5, 0.9, 0.5], r: [60, 66, 60] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.circle cx={380} cy={320} r={44}
        fill="url(#ciel-orb-aura)"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Equator and meridian rings (gives it spherical depth) */}
      <motion.ellipse cx={380} cy={320} rx={34} ry={11}
        fill="none" stroke="#87CEEB" strokeWidth={0.9} strokeOpacity={0.6}
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 320px' }}
      />
      <motion.ellipse cx={380} cy={320} rx={11} ry={34}
        fill="none" stroke="#87CEEB" strokeWidth={0.7} strokeOpacity={0.5}
        animate={{ rotate: -360 }}
        transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 320px' }}
      />
      <motion.ellipse cx={380} cy={320} rx={34} ry={34}
        fill="none" stroke="#87CEEB" strokeWidth={0.5} strokeOpacity={0.4}
        animate={{ opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Globe sphere */}
      <circle cx={380} cy={320} r={32} fill="url(#ciel-orb-sphere)" />
      <circle cx={380} cy={320} r={32} fill="url(#ciel-orb-highlight)" />

      {/* Surface latitude lines */}
      <ellipse cx={380} cy={320} rx={32} ry={10} fill="none" stroke="rgba(170,220,255,0.4)" strokeWidth={0.4} />
      <ellipse cx={380} cy={320} rx={32} ry={20} fill="none" stroke="rgba(170,220,255,0.3)" strokeWidth={0.35} />
      <ellipse cx={380} cy={320} rx={32} ry={28} fill="none" stroke="rgba(170,220,255,0.22)" strokeWidth={0.3} />

      {/* Inner glowing core */}
      <motion.circle cx={380} cy={320} r={9}
        fill="rgba(255,255,255,0.95)"
        animate={{ r: [7, 11, 7], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <circle cx={380} cy={320} r={3.5} fill="#FFFFFF" />

      {/* Orbiting holographic mini-screens — positions sampled around the orbit */}
      {CIEL_HOLO_SCREENS.map((s, i) => {
        // Sample 36 points around the orbit, offset by the screen's starting angle
        const STEPS = 36
        const positions = Array.from({ length: STEPS + 1 }, (_, k) => {
          const ang = ((s.angle + (k * 360) / STEPS) * Math.PI) / 180
          return {
            x: 380 + Math.cos(ang) * s.radius,
            y: 320 + Math.sin(ang) * s.radius,
          }
        })
        return (
          <motion.g key={`hs-${i}`}
            animate={{
              x: positions.map(p => p.x),
              y: positions.map(p => p.y),
            }}
            transition={{ duration: s.dur, repeat: Infinity, ease: 'linear' }}
          >
            <CielHoloScreen s={s} ti={i} />
          </motion.g>
        )
      })}

      {/* Data streams — particles orbiting along an intermediate radius, pulsing */}
      {CIEL_DATA_STREAMS.map((d, i) => {
        const STEPS = 36
        const radius = 56 + (i % 3) * 6
        const xs = Array.from({ length: STEPS + 1 }, (_, k) => {
          const ang = ((d.startAngle + (k * 360) / STEPS) * Math.PI) / 180
          return 380 + Math.cos(ang) * radius
        })
        const ys = Array.from({ length: STEPS + 1 }, (_, k) => {
          const ang = ((d.startAngle + (k * 360) / STEPS) * Math.PI) / 180
          return 320 + Math.sin(ang) * radius
        })
        return (
          <motion.circle key={`ds-${i}`}
            r={1.4} fill="#A8E2FF"
            animate={{ cx: xs, cy: ys, opacity: [0.4, 1, 0.4] }}
            transition={{
              cx: { duration: 18 + i, repeat: Infinity, ease: 'linear', delay: d.delay },
              cy: { duration: 18 + i, repeat: Infinity, ease: 'linear', delay: d.delay },
              opacity: { duration: d.duration, repeat: Infinity, ease: 'easeInOut', delay: d.delay },
            }}
            style={{ filter: 'drop-shadow(0 0 3px #87CEEB)' }}
          />
        )
      })}

      {/* Orbiting particle flecks (inner ring) */}
      {CIEL_PARTICLES.map((p, i) => (
        <motion.g key={`p-${i}`}
          animate={{ rotate: 360 }}
          transition={{ duration: p.duration, repeat: Infinity, ease: 'linear', delay: p.delay }}
          style={{ transformOrigin: '380px 320px' }}
        >
          <motion.circle
            cx={380} cy={320 - p.radius}
            r={p.size}
            fill="#A8E2FF"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: p.delay }}
            style={{ filter: 'drop-shadow(0 0 3px #87CEEB)' }}
          />
        </motion.g>
      ))}
    </g>
  )
}

function CielFurniture() {
  return (
    <g>
      {/* Soft inner dark pocket so the room is readable against deep space */}
      <circle cx={380} cy={320} r={120} fill="url(#ciel-inner-pocket)" />

      {/* Star chart projected on the floor */}
      <g clipPath="url(#ciel-circle-clip)" opacity={0.55}>
        {/* Galaxy spiral */}
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '380px 405px' }}
        >
          <ellipse cx={380} cy={405} rx={85} ry={28}
            fill="none" stroke="rgba(135,206,235,0.30)" strokeWidth={0.5} strokeDasharray="4 3" />
          <ellipse cx={380} cy={405} rx={65} ry={22}
            fill="none" stroke="rgba(135,206,235,0.25)" strokeWidth={0.4} strokeDasharray="3 4" />
          <ellipse cx={380} cy={405} rx={45} ry={15}
            fill="none" stroke="rgba(135,206,235,0.22)" strokeWidth={0.4} strokeDasharray="2 3" />
          {/* Constellation dots on chart */}
          {[
            [340, 405], [365, 398], [395, 408], [420, 402], [355, 412], [380, 415], [405, 410],
            [330, 410], [430, 405], [350, 392], [410, 392],
          ].map(([cx, cy], i) => (
            <motion.circle key={i} cx={cx} cy={cy} r={1.1} fill="#A8E2FF"
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2 + (i % 3) * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            />
          ))}
          {/* Connecting lines */}
          <line x1={340} y1={405} x2={365} y2={398} stroke="rgba(135,206,235,0.4)" strokeWidth={0.3} />
          <line x1={365} y1={398} x2={395} y2={408} stroke="rgba(135,206,235,0.4)" strokeWidth={0.3} />
          <line x1={395} y1={408} x2={420} y2={402} stroke="rgba(135,206,235,0.4)" strokeWidth={0.3} />
          <line x1={355} y1={412} x2={380} y2={415} stroke="rgba(135,206,235,0.4)" strokeWidth={0.3} />
          <line x1={380} y1={415} x2={405} y2={410} stroke="rgba(135,206,235,0.4)" strokeWidth={0.3} />
        </motion.g>
      </g>

      {/* Hologram scanline sweeping across the floor */}
      <g clipPath="url(#ciel-circle-clip)">
        <motion.g
          animate={{ y: [0, 240, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x={252} y={195} width={256} height={1.4} fill="rgba(135,206,235,0.45)" />
          <rect x={252} y={197} width={256} height={0.7} fill="rgba(135,206,235,0.2)" />
        </motion.g>
      </g>

      {/* Console arc — semicircle of control panels along the inner perimeter (bottom half) */}
      {Array.from({ length: 7 }, (_, i) => {
        const t = i / 6 // 0..1
        const angle = Math.PI * 0.18 + t * (Math.PI * 0.64) // ~33°..147° from positive x, lower half
        const r = 104
        const cx = 380 - r * Math.cos(angle)
        const cy = 320 + r * Math.sin(angle)
        return (
          <g key={`con-${i}`}>
            {/* console body */}
            <rect x={cx - 9} y={cy - 4} width={18} height={9} rx={1.4}
              fill="rgba(135,206,235,0.18)" stroke="#87CEEB" strokeWidth={0.55} strokeOpacity={0.7} />
            <rect x={cx - 7.5} y={cy - 2.6} width={15} height={5} rx={0.6} fill="rgba(135,206,235,0.36)" />
            <motion.line x1={cx - 6.5} y1={cy - 1} x2={cx + 6.5} y2={cy - 1}
              stroke="#A8E2FF" strokeWidth={0.4}
              animate={{ opacity: [0.3, 0.95, 0.3] }}
              transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            />
            <motion.line x1={cx - 6.5} y1={cy + 0.4} x2={cx + 4} y2={cy + 0.4}
              stroke="#A8E2FF" strokeWidth={0.35}
              animate={{ opacity: [0.2, 0.8, 0.2] }}
              transition={{ duration: 1.7 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 + 0.3 }}
            />
            {/* Key lights */}
            {[-5, -2, 1, 4].map((dx, j) => (
              <motion.circle key={j} cx={cx + dx} cy={cy + 3.4} r={0.6}
                fill={j === 0 ? '#16FF80' : j === 1 ? '#A8E2FF' : j === 2 ? '#87CEEB' : '#FFD66B'}
                animate={{ opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 1.0 + (j * 0.2), repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 + j * 0.1 }}
              />
            ))}
          </g>
        )
      })}

      {/* Wall blinking status LEDs around inside perimeter */}
      {Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * 2 * Math.PI - Math.PI / 2
        // Skip cardinals where corridors are
        const deg = ((i / 24) * 360 + 90) % 360
        if (Math.abs(deg) < 10 || Math.abs(deg - 90) < 10 || Math.abs(deg - 180) < 10 || Math.abs(deg - 270) < 10) return null
        const r = 119
        return (
          <motion.circle key={`led-${i}`}
            cx={380 + r * Math.cos(angle)} cy={320 + r * Math.sin(angle)}
            r={0.9} fill="#87CEEB"
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 1.3 + (i % 4) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: (i % 7) * 0.3 }}
            style={{ filter: 'drop-shadow(0 0 2px #87CEEB)' }}
          />
        )
      })}

      {/* Central command orb */}
      <CielCommandOrb />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// NA'VI — Server Room (floor 270,40 → 490,160)
// Floor-to-ceiling racks all walls, dense matrix, holographic
// network topology, cables, blue/purple LED strips
// ─────────────────────────────────────────────────────────────
function NaviFurniture() {
  return (
    <g>
      {/* Inner dark pocket */}
      <rect x={270} y={40} width={220} height={120} fill="url(#navi-inner-pocket)" />

      {/* Circuit floor texture */}
      <rect x={270} y={40} width={220} height={120} fill="url(#navi-circuit)" />

      {/* Floor LED strips (blue/purple, glowing) */}
      <motion.rect x={273} y={155} width={214} height={1.6} fill="#A78BFA"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: 'drop-shadow(0 0 3px #A78BFA)' }}
      />
      <motion.rect x={273} y={43} width={214} height={1.6} fill="#6B8FFF"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        style={{ filter: 'drop-shadow(0 0 3px #6B8FFF)' }}
      />

      {/* Side-wall vertical LED accents */}
      <motion.rect x={272} y={48} width={1.4} height={108} fill="#A78BFA"
        animate={{ opacity: [0.3, 0.9, 0.3] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: 'drop-shadow(0 0 2px #A78BFA)' }}
      />
      <motion.rect x={486.6} y={48} width={1.4} height={108} fill="#A78BFA"
        animate={{ opacity: [0.3, 0.9, 0.3] }}
        transition={{ duration: 3.3, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
        style={{ filter: 'drop-shadow(0 0 2px #A78BFA)' }}
      />

      {/* Matrix code scrolling across back wall (clipped) */}
      <g clipPath="url(#navi-floor-clip)">
        {MATRIX_COLS.map((col, i) => (
          <motion.g key={`matrix-${i}`}
            animate={{ y: [-50, 130] }}
            transition={{ duration: col.speed, repeat: Infinity, ease: 'linear', delay: col.delay }}
          >
            {col.chars.map((c, ci) => (
              <text key={ci} x={col.x} y={45 + c.y}
                fill={ci % 8 === 0 ? '#FFFFFF' : '#16FF80'} fillOpacity={c.opacity}
                style={{ fontSize: '5.5px', fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}
              >
                {c.char}
              </text>
            ))}
          </motion.g>
        ))}
      </g>

      {/* Left-wall server racks (floor-to-ceiling, 7 tall units) */}
      {[46, 62, 78, 94, 110, 126, 142].map((y, i) => (
        <g key={`L${i}`}>
          <rect x={273} y={y - 0.5} width={19} height={15} fill="rgba(167,139,250,0.08)" />
          <rect x={275} y={y} width={15} height={14} rx={1.2} fill="rgba(28,20,55,0.95)" stroke="#A78BFA" strokeWidth={0.55} strokeOpacity={0.75} />
          {/* Drive bays */}
          {[1.6, 3.2, 4.8, 6.4, 8.0].map(dy => (
            <line key={dy} x1={276} y1={y + dy} x2={289} y2={y + dy} stroke="#A78BFA" strokeWidth={0.25} strokeOpacity={0.45} />
          ))}
          {/* Status panel */}
          <rect x={276.5} y={y + 10} width={12} height={2.4} fill="rgba(22,255,128,0.32)" />
          {/* LEDs */}
          <motion.circle cx={277.5} cy={y + 12.6} r={0.65} fill="#16FF80"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.0 + (i % 3) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
          />
          <motion.circle cx={280.5} cy={y + 12.6} r={0.65} fill="#A78BFA"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.3 + (i % 2) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 + 0.2 }}
          />
          <motion.circle cx={283.5} cy={y + 12.6} r={0.65} fill="#EF4444"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2 + (i % 3) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.27 + 0.4 }}
          />
          <motion.circle cx={286.5} cy={y + 12.6} r={0.65} fill="#FFD66B"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.6 + (i % 4) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.22 + 0.6 }}
          />
        </g>
      ))}

      {/* Right-wall server racks */}
      {[46, 62, 78, 94, 110, 126, 142].map((y, i) => (
        <g key={`R${i}`}>
          <rect x={468} y={y - 0.5} width={19} height={15} fill="rgba(167,139,250,0.08)" />
          <rect x={470} y={y} width={15} height={14} rx={1.2} fill="rgba(28,20,55,0.95)" stroke="#A78BFA" strokeWidth={0.55} strokeOpacity={0.75} />
          {[1.6, 3.2, 4.8, 6.4, 8.0].map(dy => (
            <line key={dy} x1={471} y1={y + dy} x2={484} y2={y + dy} stroke="#A78BFA" strokeWidth={0.25} strokeOpacity={0.45} />
          ))}
          <rect x={471.5} y={y + 10} width={12} height={2.4} fill="rgba(22,255,128,0.32)" />
          <motion.circle cx={472.5} cy={y + 12.6} r={0.65} fill="#16FF80"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1 + (i % 3) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 + 0.3 }}
          />
          <motion.circle cx={475.5} cy={y + 12.6} r={0.65} fill="#A78BFA"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4 + (i % 2) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.21 + 0.5 }}
          />
          <motion.circle cx={478.5} cy={y + 12.6} r={0.65} fill="#EF4444"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.3 + (i % 3) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 + 0.7 }}
          />
          <motion.circle cx={481.5} cy={y + 12.6} r={0.65} fill="#FFD66B"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.6 + (i % 4) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.24 + 0.9 }}
          />
        </g>
      ))}

      {/* Top-wall monitors (more, denser) */}
      {[300, 322, 344, 366, 388, 410, 432, 454].map((x, i) => (
        <g key={`mon-${i}`}>
          <motion.rect x={x - 1.5} y={31.5} width={16} height={11}
            fill="rgba(22,255,128,0.12)"
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }}
          />
          <rect x={x} y={33} width={13} height={9} rx={1} fill="rgba(167,139,250,0.22)" stroke="#A78BFA" strokeWidth={0.5} strokeOpacity={0.75} />
          <rect x={x + 1} y={34} width={11} height={5.5} rx={0.5} fill="rgba(22,255,128,0.22)" />
          <motion.line x1={x + 1.5} y1={36} x2={x + 11.5} y2={36}
            stroke="#16FF80" strokeWidth={0.45}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
          />
          <motion.line x1={x + 1.5} y1={37.6} x2={x + 8.5} y2={37.6}
            stroke="#16FF80" strokeWidth={0.35}
            animate={{ opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 + 0.3 }}
          />
        </g>
      ))}

      {/* Holographic network topology floating in the middle of the room */}
      <g opacity={0.85}>
        {NAVI_EDGES.map(([a, b], i) => (
          <motion.line key={`ne-${i}`}
            x1={NAVI_NODES[a].x} y1={NAVI_NODES[a].y}
            x2={NAVI_NODES[b].x} y2={NAVI_NODES[b].y}
            stroke="#A78BFA" strokeWidth={0.5}
            animate={{ opacity: [0.25, 0.85, 0.25] }}
            transition={{ duration: 1.8 + (i % 5) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}
          />
        ))}
        {NAVI_NODES.map((n, i) => (
          <g key={`nn-${i}`}>
            <motion.circle cx={n.x} cy={n.y} r={2.6} fill="none" stroke="#A78BFA" strokeWidth={0.55}
              animate={{ r: [2.2, 3.4, 2.2], opacity: [0.4, 0.95, 0.4] }}
              transition={{ duration: 2 + (i % 4) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
            />
            <motion.circle cx={n.x} cy={n.y} r={1.2}
              fill={i % 4 === 0 ? '#16FF80' : i % 4 === 1 ? '#A78BFA' : i % 4 === 2 ? '#6B8FFF' : '#FFFFFF'}
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 1.2 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }}
              style={{ filter: 'drop-shadow(0 0 2.5px currentColor)' }}
            />
          </g>
        ))}
        {/* Packets traversing edges */}
        {NAVI_EDGES.slice(0, 6).map(([a, b], i) => (
          <motion.circle key={`pkt-${i}`} r={1}
            fill="#16FF80"
            animate={{
              cx: [NAVI_NODES[a].x, NAVI_NODES[b].x],
              cy: [NAVI_NODES[a].y, NAVI_NODES[b].y],
              opacity: [0.2, 1, 0.2],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear', delay: i * 0.3 }}
            style={{ filter: 'drop-shadow(0 0 3px #16FF80)' }}
          />
        ))}
      </g>

      {/* Ceiling conduits/pipes */}
      <g>
        <line x1={296} y1={45} x2={464} y2={45} stroke="rgba(120,100,180,0.5)" strokeWidth={1.4} />
        <line x1={296} y1={47.5} x2={464} y2={47.5} stroke="rgba(80,60,140,0.4)" strokeWidth={0.8} />
        {[310, 340, 370, 400, 430, 460].map((x, i) => (
          <motion.circle key={i} cx={x} cy={46} r={0.6} fill="#A78BFA"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            style={{ filter: 'drop-shadow(0 0 2px #A78BFA)' }}
          />
        ))}
      </g>

      {/* Cable runs across floor */}
      <g opacity={0.55}>
        <path d="M 296 154 Q 320 145, 340 152 T 384 150 T 430 155 T 464 152"
          fill="none" stroke="#A78BFA" strokeWidth={0.8} />
        <path d="M 296 152 Q 325 158, 350 150 T 396 152 T 440 150 T 464 154"
          fill="none" stroke="#6B8FFF" strokeWidth={0.7} />
      </g>

      {/* Cooling vents on walls */}
      {[55, 90, 125].map((y, i) => (
        <g key={`vL-${i}`}>
          <rect x={294} y={y} width={6} height={9} rx={0.5} fill="rgba(35,25,55,0.85)" stroke="#A78BFA" strokeWidth={0.35} strokeOpacity={0.55} />
          {[0, 2, 4, 6].map(dy => (
            <line key={dy} x1={295} y1={y + 1.5 + dy} x2={299} y2={y + 1.5 + dy} stroke="#A78BFA" strokeOpacity={0.5} strokeWidth={0.3} />
          ))}
        </g>
      ))}
      {[55, 90, 125].map((y, i) => (
        <g key={`vR-${i}`}>
          <rect x={460} y={y} width={6} height={9} rx={0.5} fill="rgba(35,25,55,0.85)" stroke="#A78BFA" strokeWidth={0.35} strokeOpacity={0.55} />
          {[0, 2, 4, 6].map(dy => (
            <line key={dy} x1={461} y1={y + 1.5 + dy} x2={465} y2={y + 1.5 + dy} stroke="#A78BFA" strokeOpacity={0.5} strokeWidth={0.3} />
          ))}
        </g>
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// SKYE — Retro Workshop (floor 270,480 → 490,600)
// CRT scanlines, pixel art posters, oscilloscope, floppy racks,
// circuit boards, Edison bulb glow
// ─────────────────────────────────────────────────────────────
function SkyeFurniture() {
  return (
    <g>
      {/* Inner pocket — warm amber */}
      <rect x={270} y={480} width={220} height={120} fill="url(#skye-inner-pocket)" />

      {/* Wooden plank floor */}
      <rect x={270} y={480} width={220} height={120} fill="url(#skye-wood)" />

      {/* Edison bulb amber light wash (flickers) */}
      <motion.rect x={270} y={480} width={220} height={120}
        fill="rgba(255,180,60,0.10)"
        animate={{ opacity: [1, 0.5, 1, 0.85, 1, 1, 0.45, 1, 0.92, 1] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
      />

      {/* Hanging Edison bulbs */}
      {[300, 380, 460].map((x, i) => (
        <g key={`bulb-${i}`}>
          <line x1={x} y1={480} x2={x} y2={488} stroke="rgba(120,80,40,0.7)" strokeWidth={0.5} />
          <motion.circle cx={x} cy={491} r={2.8}
            fill="rgba(255,200,80,0.85)" stroke="#FFB73C" strokeWidth={0.4}
            animate={{ opacity: [0.7, 1, 0.6, 1, 0.8, 1, 0.55, 1] }}
            transition={{ duration: 4.5 + i * 0.7, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }}
            style={{ filter: 'drop-shadow(0 0 5px #FFB73C)' }}
          />
          <circle cx={x - 0.6} cy={490.5} r={0.7} fill="rgba(255,255,200,0.95)" />
        </g>
      ))}

      {/* Workbench across top */}
      <rect x={278} y={494} width={204} height={12} rx={1.4}
        fill="rgba(110,70,40,0.85)" stroke="#F59E0B" strokeWidth={0.55} strokeOpacity={0.6} />
      <line x1={278} y1={499} x2={482} y2={499} stroke="rgba(60,40,18,0.6)" strokeWidth={0.4} />

      {/* CRT monitors with green phosphor scanlines — 5 of them */}
      {([[290, 494], [328, 494], [366, 494], [404, 494], [442, 494]] as const).map(([x, y], i) => (
        <g key={`crt-${i}`}>
          {/* Glow halo */}
          <motion.rect x={x - 2} y={y - 15} width={20} height={18}
            fill="rgba(22,255,128,0.18)"
            animate={{ opacity: [0.45, 0.85, 0.45] }}
            transition={{ duration: 2.4 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
            style={{ filter: 'blur(2px)' }}
          />
          {/* Beige plastic CRT housing */}
          <rect x={x} y={y - 13} width={16} height={15} rx={3.5}
            fill="rgba(180,160,120,0.4)" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.85} />
          {/* CRT bezel */}
          <rect x={x + 1.3} y={y - 11.7} width={13.4} height={9.5} rx={1.5}
            fill="rgba(20,30,18,0.95)" stroke="#3D5E33" strokeWidth={0.5} strokeOpacity={0.85} />
          {/* Phosphor screen */}
          <rect x={x + 1.8} y={y - 11.2} width={12.4} height={8.6} rx={1} fill="rgba(8,40,18,1)" />
          {/* Scanlines (horizontal subtle lines) */}
          {[0.8, 2.0, 3.2, 4.4, 5.6, 6.8, 8.0].map(dy => (
            <line key={dy} x1={x + 1.8} y1={y - 11.2 + dy} x2={x + 14.2} y2={y - 11.2 + dy}
              stroke="rgba(22,255,128,0.18)" strokeWidth={0.3} />
          ))}
          {/* Green phosphor text rows */}
          <motion.rect x={x + 2.4} y={y - 10.4} width={9 + (i % 3) * 1.5} height={0.7}
            fill="rgba(22,255,128,0.85)"
            animate={{ opacity: [0.5, 1, 0.5], width: [9, 11, 9] }}
            transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
          />
          <motion.rect x={x + 2.4} y={y - 8.4} width={7 + (i % 4)} height={0.6}
            fill="rgba(22,255,128,0.7)"
            animate={{ opacity: [0.3, 0.85, 0.3] }}
            transition={{ duration: 1.9 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 + 0.3 }}
          />
          <motion.rect x={x + 2.4} y={y - 6.4} width={8 + (i % 2) * 2} height={0.6}
            fill="rgba(22,255,128,0.65)"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 1.7 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.27 + 0.6 }}
          />
          {/* Phosphor cursor */}
          <motion.rect x={x + 2.4} y={y - 4.2} width={1.4} height={0.9} fill="#16FF80"
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear', delay: i * 0.18 }}
          />
          {/* Vertical sweep line (scanline animation) */}
          <motion.rect x={x + 1.8} width={12.4} height={0.45}
            fill="rgba(160,255,180,0.4)"
            animate={{ y: [y - 11.2, y - 2.6, y - 11.2] }}
            transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          />
          {/* Power LED */}
          <motion.circle cx={x + 14} cy={y + 0.6} r={0.6} fill="#FFAB45"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.4 + i * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
          />
        </g>
      ))}

      {/* Keyboards in front of CRTs */}
      {[294, 332, 370, 408, 446].map((x, i) => (
        <g key={`kb-${i}`}>
          <rect x={x} y={501} width={12} height={3.5} rx={0.5}
            fill="rgba(70,50,25,0.85)" stroke="#A88860" strokeWidth={0.35} strokeOpacity={0.7} />
          {[0, 1.6, 3.2, 4.8, 6.4, 8.0, 9.6].map((dx, j) => (
            <rect key={j} x={x + 0.7 + dx} y={501.8} width={1} height={1.9} fill="rgba(180,140,80,0.55)" />
          ))}
        </g>
      ))}

      {/* Circuit board wall decoration (left side) */}
      <g>
        <rect x={273} y={520} width={28} height={36} rx={1.4}
          fill="rgba(20,55,28,0.85)" stroke="#3D5E33" strokeWidth={0.55} strokeOpacity={0.85} />
        {/* Traces */}
        <line x1={276} y1={526} x2={298} y2={526} stroke="#16FF80" strokeOpacity={0.7} strokeWidth={0.35} />
        <line x1={276} y1={532} x2={290} y2={532} stroke="#16FF80" strokeOpacity={0.55} strokeWidth={0.35} />
        <line x1={295} y1={532} x2={295} y2={548} stroke="#16FF80" strokeOpacity={0.55} strokeWidth={0.3} />
        <line x1={278} y1={540} x2={295} y2={540} stroke="#16FF80" strokeOpacity={0.55} strokeWidth={0.3} />
        <line x1={278} y1={540} x2={278} y2={548} stroke="#16FF80" strokeOpacity={0.55} strokeWidth={0.3} />
        {/* Chips */}
        <rect x={279} y={533.5} width={5} height={3.5} fill="rgba(40,30,15,0.95)" stroke="#FFB73C" strokeWidth={0.3} />
        <rect x={286} y={544} width={6.5} height={4} fill="rgba(40,30,15,0.95)" stroke="#FFB73C" strokeWidth={0.3} />
        {/* Pads */}
        {[529, 537, 545, 551].map((y, i) => (
          <motion.circle key={i} cx={276 + (i % 2) * 19} cy={y} r={0.5} fill="#FFD66B"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }}
          />
        ))}
      </g>

      {/* Pixel art poster - "ghost" sprite (left wall) */}
      <g>
        <rect x={303} y={520} width={26} height={26} fill="rgba(40,28,12,0.85)" stroke="#FFB73C" strokeWidth={0.55} strokeOpacity={0.85} />
        {SKYE_PIXEL_ART.map((row, ry) =>
          row.split('').map((ch, cx) => ch === 'X' ? (
            <rect key={`pa-${ry}-${cx}`}
              x={305 + cx * 2.1} y={522 + ry * 2.5}
              width={2.0} height={2.4} fill="#FFB73C" />
          ) : null)
        )}
      </g>

      {/* Pixel art poster - "heart" (small, next to ghost) */}
      <g>
        <rect x={332} y={520} width={20} height={20} fill="rgba(40,28,12,0.85)" stroke="#FF6B6B" strokeWidth={0.55} strokeOpacity={0.85} />
        {SKYE_PIXEL_HEART.map((row, ry) =>
          row.split('').map((ch, cx) => ch === 'X' ? (
            <rect key={`ph-${ry}-${cx}`}
              x={334 + cx * 2.1} y={522 + ry * 2.7}
              width={2.0} height={2.6} fill="#FF6B6B" />
          ) : null)
        )}
      </g>

      {/* Oscilloscope (center-bottom) */}
      <g>
        <rect x={388} y={522} width={68} height={32} rx={2}
          fill="rgba(180,160,120,0.4)" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.85} />
        <rect x={391} y={525} width={62} height={26} rx={1.2}
          fill="rgba(8,40,18,1)" stroke="#3D5E33" strokeWidth={0.4} strokeOpacity={0.85} />
        {/* Grid */}
        {[527, 532, 537, 542, 547].map(y => (
          <line key={y} x1={392} y1={y} x2={452} y2={y} stroke="rgba(22,255,128,0.13)" strokeWidth={0.3} />
        ))}
        {[396, 408, 420, 432, 444].map(x => (
          <line key={x} x1={x} y1={526} x2={x} y2={550} stroke="rgba(22,255,128,0.13)" strokeWidth={0.3} />
        ))}
        {/* Waveform */}
        <motion.polyline
          points={SKYE_WAVE_POINTS.map(p => `${p.x},${p.baseY - p.amp - 2}`).join(' ')}
          fill="none" stroke="#16FF80" strokeWidth={0.7}
          animate={{
            points: [
              SKYE_WAVE_POINTS.map(p => `${p.x},${p.baseY - p.amp - 2}`).join(' '),
              SKYE_WAVE_POINTS.map(p => `${p.x},${p.baseY + p.amp - 12}`).join(' '),
              SKYE_WAVE_POINTS.map(p => `${p.x},${p.baseY - p.amp - 2}`).join(' '),
            ],
          }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 0 2px #16FF80)' }}
        />
        {/* Controls */}
        <circle cx={396} cy={557} r={1.6} fill="rgba(180,160,120,0.55)" stroke="#A88860" strokeWidth={0.35} />
        <circle cx={404} cy={557} r={1.6} fill="rgba(180,160,120,0.55)" stroke="#A88860" strokeWidth={0.35} />
        <rect x={412} y={555.5} width={5} height={3} fill="rgba(60,40,20,0.85)" />
        <rect x={420} y={555.5} width={5} height={3} fill="rgba(60,40,20,0.85)" />
      </g>

      {/* Floppy disk rack (right wall) */}
      <g>
        <rect x={462} y={520} width={20} height={48} rx={1}
          fill="rgba(60,40,25,0.92)" stroke="#A88860" strokeWidth={0.45} strokeOpacity={0.75} />
        {[523, 530, 537, 544, 551, 558, 565].map((y, i) => (
          <g key={`fr-${i}`}>
            <rect x={464} y={y} width={16} height={5}
              fill={['rgba(60,40,25,0.95)','rgba(180,160,120,0.6)','rgba(60,40,25,0.95)','rgba(180,80,50,0.6)','rgba(60,40,25,0.95)','rgba(80,140,180,0.6)','rgba(60,40,25,0.95)'][i]}
              stroke="#A88860" strokeWidth={0.3} strokeOpacity={0.55} />
            <rect x={466} y={y + 0.5} width={3.5} height={1.6} fill="rgba(255,210,140,0.6)" />
          </g>
        ))}
      </g>

      {/* Tower PC (left of CRTs, on floor) */}
      <g>
        <rect x={278} y={560} width={14} height={32} rx={1}
          fill="rgba(180,160,120,0.4)" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.85} />
        <line x1={281} y1={566} x2={289} y2={566} stroke="rgba(60,40,18,0.7)" strokeWidth={0.4} />
        <line x1={281} y1={570} x2={289} y2={570} stroke="rgba(60,40,18,0.55)" strokeWidth={0.4} />
        <rect x={281} y={574} width={8} height={6.5} fill="rgba(40,30,12,0.95)" stroke="#3D5E33" strokeWidth={0.3} />
        <motion.rect x={281.5} y={576} width={5} height={0.4} fill="#16FF80"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect x={281.5} y={577.4} width={4} height={0.4} fill="#16FF80"
          animate={{ opacity: [0.3, 0.85, 0.3] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        />
        <motion.circle cx={285} cy={587} r={1} fill="#FFB73C"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      </g>

      {/* Tape reel deck (lower mid-left) */}
      <g>
        <rect x={302} y={567} width={26} height={16} rx={1.2}
          fill="rgba(60,40,25,0.92)" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.75} />
        <motion.circle cx={310} cy={575} r={4.4} fill="none" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.9}
          animate={{ rotate: 360 }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '310px 575px' }}
        />
        <motion.circle cx={320} cy={575} r={4.4} fill="none" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.9}
          animate={{ rotate: 360 }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '320px 575px' }}
        />
        <circle cx={310} cy={575} r={1.4} fill="rgba(40,30,15,0.95)" />
        <circle cx={320} cy={575} r={1.4} fill="rgba(40,30,15,0.95)" />
        <line x1={310} y1={572} x2={320} y2={572} stroke="rgba(40,30,15,0.7)" strokeWidth={0.5} />
      </g>

      {/* Stack of floppy disks on workbench */}
      {([[336, 569], [342, 567], [348, 565], [354, 568]] as const).map(([x, y], i) => (
        <g key={`fd-${i}`}>
          <rect x={x} y={y} width={7} height={7} rx={0.5}
            fill={['rgba(80,60,30,0.95)','rgba(70,55,30,0.92)','rgba(60,45,25,0.95)','rgba(50,40,20,0.92)'][i % 4]}
            stroke="#A88860" strokeWidth={0.3} strokeOpacity={0.6} />
          <rect x={x + 1.6} y={y + 0.6} width={3.8} height={2} fill="rgba(245,158,11,0.6)" />
          <circle cx={x + 3.5} cy={y + 4.6} r={0.7} fill="rgba(60,40,18,0.85)" />
        </g>
      ))}

      {/* Soldering iron in holder */}
      <g>
        <line x1={362} y1={566} x2={362} y2={585} stroke="rgba(180,180,200,0.7)" strokeWidth={0.7} />
        <rect x={360} y={585} width={4} height={3} fill="rgba(180,140,80,0.85)" />
        <line x1={362} y1={566} x2={359} y2={560} stroke="rgba(60,40,18,0.85)" strokeWidth={0.5} />
        <motion.circle cx={362} cy={566} r={0.9} fill="#FF6B3C"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ filter: 'drop-shadow(0 0 2px #FF6B3C)' }}
        />
      </g>

      {/* Document piles along bottom */}
      {[373, 392, 411, 432, 450, 470].map((x, i) => (
        <g key={`d-${i}`}>
          <rect x={x} y={588} width={10 + (i % 2) * 4} height={6} rx={0.4}
            fill="rgba(220,200,150,0.55)" stroke="#A88860" strokeWidth={0.3} strokeOpacity={0.65} />
          <line x1={x + 2} y1={591} x2={x + 7 + (i % 2) * 3} y2={591}
            stroke="rgba(80,60,30,0.55)" strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// TEMPEST — Library (floor 575,230 → 725,410)
// Towering bookshelves all walls, floating books, reading orb,
// scrolls, constellation ceiling, warm candle glow
// ─────────────────────────────────────────────────────────────
function TempestFurniture() {
  return (
    <g>
      {/* Inner pocket — warm candlelight */}
      <rect x={575} y={230} width={150} height={180} fill="url(#tempest-inner-pocket)" />

      {/* Stone tile floor */}
      <rect x={575} y={230} width={150} height={180} fill="url(#tempest-stones)" />

      {/* Constellation ceiling — clipped to upper portion */}
      <g opacity={0.85}>
        {TEMPEST_STARS.map((s, i) => (
          <motion.circle key={`cs-${i}`} cx={s.x} cy={s.y} r={s.size}
            fill="rgba(255,250,210,1)"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: s.twinkleDur, repeat: Infinity, ease: 'easeInOut', delay: s.twinkleDelay }}
            style={{ filter: 'drop-shadow(0 0 2px rgba(255,250,210,0.85))' }}
          />
        ))}
        {TEMPEST_CONSTELLATION_LINES.map(([a, b], i) => (
          <line key={`cl-${i}`}
            x1={TEMPEST_STARS[a].x} y1={TEMPEST_STARS[a].y}
            x2={TEMPEST_STARS[b].x} y2={TEMPEST_STARS[b].y}
            stroke="rgba(255,236,170,0.32)" strokeWidth={0.35}
          />
        ))}
      </g>

      {/* Top bookshelf (above constellation, slim) */}
      <rect x={581} y={266} width={138} height={11} rx={1}
        fill="rgba(50,40,55,0.92)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {Array.from({ length: 46 }, (_, j) => {
        const x = 582 + j * 3
        const w = 2 + ((j % 3) === 0 ? 0.7 : 0)
        return <rect key={`tsb-${j}`} x={x} y={268} width={w} height={8} fill={bookColor(j * 5 + 1)} />
      })}

      {/* Left bookshelf — 12 rows */}
      <rect x={577} y={279} width={11} height={124} rx={1}
        fill="rgba(50,40,55,0.92)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {[281, 292, 303, 314, 325, 336, 347, 358, 369, 380, 391].map((y, i) => (
        <g key={`Lbk-${i}`}>
          <line x1={577} y1={y + 9} x2={588} y2={y + 9} stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.4} />
          {[578.5, 580.8, 583.1, 585.4].map((x, j) => (
            <rect key={j} x={x} y={y} width={1.9 + ((i + j) % 3 === 0 ? 0.6 : 0)} height={9}
              fill={bookColor(i * 7 + j * 3)} />
          ))}
        </g>
      ))}

      {/* Right bookshelf — 12 rows */}
      <rect x={712} y={279} width={11} height={124} rx={1}
        fill="rgba(50,40,55,0.92)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {[281, 292, 303, 314, 325, 336, 347, 358, 369, 380, 391].map((y, i) => (
        <g key={`Rbk-${i}`}>
          <line x1={712} y1={y + 9} x2={723} y2={y + 9} stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.4} />
          {[713.5, 715.8, 718.1, 720.4].map((x, j) => (
            <rect key={j} x={x} y={y} width={1.9 + ((i + j) % 4 === 0 ? 0.6 : 0)} height={9}
              fill={bookColor(i * 5 + j * 11 + 2)} />
          ))}
        </g>
      ))}

      {/* Bottom bookshelf — along the lower wall */}
      <rect x={596} y={395} width={108} height={11} rx={1}
        fill="rgba(50,40,55,0.92)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {Array.from({ length: 36 }, (_, j) => {
        const x = 597 + j * 3
        const w = 2 + ((j % 3) === 0 ? 0.7 : 0)
        return <rect key={`tbb-${j}`} x={x} y={397} width={w} height={8} fill={bookColor(j * 7 + 3)} />
      })}

      {/* Reading orb / crystal ball — large, central, glowing */}
      <g>
        {/* outer glow */}
        <motion.circle cx={650} cy={320} r={28}
          fill="rgba(255,236,170,0.10)"
          animate={{ opacity: [0.5, 0.9, 0.5], r: [26, 30, 26] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle cx={650} cy={320} r={18}
          fill="rgba(255,236,170,0.22)"
          animate={{ opacity: [0.55, 0.95, 0.55] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Orb body */}
        <circle cx={650} cy={320} r={13} fill="url(#tempest-orb-grad)" stroke="rgba(255,240,180,0.6)" strokeWidth={0.5} />
        {/* Inner swirl */}
        <motion.ellipse cx={650} cy={320} rx={10} ry={3}
          fill="none" stroke="rgba(255,236,170,0.55)" strokeWidth={0.4}
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '650px 320px' }}
        />
        <motion.ellipse cx={650} cy={320} rx={3} ry={10}
          fill="none" stroke="rgba(255,236,170,0.4)" strokeWidth={0.4}
          animate={{ rotate: -360 }}
          transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '650px 320px' }}
        />
        {/* Bright core */}
        <motion.circle cx={650} cy={320} r={3.5}
          fill="rgba(255,250,225,0.95)"
          animate={{ r: [3, 4.5, 3], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Orb stand */}
        <path d="M 643,332 L 657,332 L 654,338 L 646,338 Z"
          fill="rgba(80,60,40,0.85)" stroke="rgba(180,140,80,0.8)" strokeWidth={0.4} />
        <rect x={645} y={338} width={10} height={2} fill="rgba(80,60,40,0.85)" stroke="rgba(180,140,80,0.7)" strokeWidth={0.35} />
      </g>

      {/* Reading desk (lower right of orb) */}
      <rect x={628} y={348} width={44} height={26} rx={2.5}
        fill="rgba(80,65,55,0.75)" stroke="#A88860" strokeWidth={0.55} strokeOpacity={0.7} />
      <rect x={630} y={350} width={40} height={22} rx={1.5} fill="rgba(229,231,235,0.06)" />
      {/* Open book on desk */}
      <rect x={636} y={354} width={28} height={14} rx={0.6}
        fill="rgba(255,250,235,0.7)" stroke="#A88860" strokeWidth={0.35} strokeOpacity={0.85} />
      <line x1={650} y1={354} x2={650} y2={368} stroke="rgba(80,60,40,0.7)" strokeWidth={0.5} />
      {[357, 360, 363, 366].map(y => (
        <g key={`pg-${y}`}>
          <line x1={638} y1={y} x2={649} y2={y} stroke="rgba(80,60,40,0.6)" strokeWidth={0.3} />
          <line x1={651} y1={y} x2={662} y2={y} stroke="rgba(80,60,40,0.6)" strokeWidth={0.3} />
        </g>
      ))}

      {/* Candles on desk */}
      <g>
        <rect x={632} y={344} width={2} height={4} fill="rgba(220,200,150,0.85)" />
        <line x1={633} y1={342} x2={633} y2={343.5} stroke="rgba(60,40,18,0.6)" strokeWidth={0.4} />
        <motion.path d="M 632.6,343 Q 633,340 633.5,343 Z"
          fill="rgba(255,200,80,0.85)"
          animate={{ opacity: [0.6, 1, 0.6], d: ['M 632.6,343 Q 633,340 633.5,343 Z', 'M 632.5,343 Q 633,339.5 633.6,343 Z', 'M 632.6,343 Q 633,340 633.5,343 Z'] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 0 1.5px #FFB73C)' }}
        />
      </g>
      <g>
        <rect x={666} y={346} width={2} height={3} fill="rgba(220,200,150,0.85)" />
        <line x1={667} y1={344.5} x2={667} y2={346} stroke="rgba(60,40,18,0.6)" strokeWidth={0.4} />
        <motion.path d="M 666.6,345 Q 667,342 667.5,345 Z"
          fill="rgba(255,200,80,0.85)"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
          style={{ filter: 'drop-shadow(0 0 1.5px #FFB73C)' }}
        />
      </g>

      {/* Floating books around the orb */}
      {([
        [600, 296, 0,   3.4],
        [700, 290, 1.6, 3.8],
        [605, 350, 0.5, 4.0],
        [697, 360, 1.1, 3.6],
        [610, 320, 2.0, 4.2],
        [690, 320, 0.8, 3.7],
      ] as const).map(([x, y, delay, dur], i) => (
        <motion.g key={`fb-${i}`}
          animate={{ y: [0, -5, 0], rotate: [-3, 3, -3] }}
          transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut', delay }}
          style={{ transformOrigin: `${x + 5}px ${y + 4}px` }}
        >
          <rect x={x} y={y} width={11} height={9} rx={0.5}
            fill={bookColor(i * 11 + 5)} stroke="#E5E7EB" strokeWidth={0.4} strokeOpacity={0.7} />
          <line x1={x + 4} y1={y} x2={x + 4} y2={y + 9} stroke="rgba(255,250,225,0.7)" strokeWidth={0.4} />
          <line x1={x + 5.5} y1={y + 2.5} x2={x + 10} y2={y + 2.5}
            stroke="rgba(255,250,225,0.5)" strokeWidth={0.3} />
          <line x1={x + 5.5} y1={y + 4.5} x2={x + 10} y2={y + 4.5}
            stroke="rgba(255,250,225,0.5)" strokeWidth={0.3} />
          <line x1={x + 5.5} y1={y + 6.5} x2={x + 9} y2={y + 6.5}
            stroke="rgba(255,250,225,0.5)" strokeWidth={0.3} />
        </motion.g>
      ))}

      {/* Scrolls scattered */}
      <g>
        <g transform="rotate(-15, 605, 380)">
          <rect x={602} y={378} width={14} height={3.5} rx={1.5}
            fill="rgba(220,200,150,0.85)" stroke="rgba(120,90,40,0.85)" strokeWidth={0.35} />
          <circle cx={602.5} cy={379.7} r={1.2} fill="rgba(180,140,80,0.85)" />
          <circle cx={615.5} cy={379.7} r={1.2} fill="rgba(180,140,80,0.85)" />
        </g>
        <g transform="rotate(20, 695, 378)">
          <rect x={692} y={376} width={12} height={3.5} rx={1.5}
            fill="rgba(220,200,150,0.8)" stroke="rgba(120,90,40,0.8)" strokeWidth={0.35} />
          <circle cx={692.5} cy={377.7} r={1.2} fill="rgba(180,140,80,0.8)" />
          <circle cx={703.5} cy={377.7} r={1.2} fill="rgba(180,140,80,0.8)" />
        </g>
      </g>

      {/* Dust particles */}
      <g clipPath="url(#tempest-floor-clip)">
        {TEMPEST_DUST.map(d => (
          <motion.circle key={`dust-${d.id}`}
            cx={d.startX} cy={d.startY} r={d.size}
            fill="rgba(255,250,225,0.95)"
            animate={{
              x: d.xDrift, y: d.yDrift,
              opacity: [d.baseOpacity * 0.4, d.baseOpacity, d.baseOpacity * 0.5, d.baseOpacity * 0.8, d.baseOpacity * 0.4],
            }}
            transition={{ duration: d.duration, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
          />
        ))}
      </g>
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// RED — Security Bunker (floor 35,230 → 185,410)
// Drones, radar sweep, monitor wall, weapon rack, blast door,
// pulsing alert, tactical map, security grid floor
// ─────────────────────────────────────────────────────────────
function RedFurniture() {
  return (
    <g>
      {/* Inner pocket — dark red bunker */}
      <rect x={35} y={230} width={150} height={180} fill="url(#red-inner-pocket)" />

      {/* Hex grate floor */}
      <g opacity={0.6}>
        {RED_FLOOR_HEXES.map(h => (
          <polygon key={h.key}
            points={hexPoints(h.cx, h.cy, 3.6)}
            fill="rgba(239,68,68,0.06)"
            stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.65} />
        ))}
      </g>

      {/* Warning stripes on top and bottom (more bunker feel) */}
      <rect x={36} y={232} width={148} height={5} fill="url(#warning-stripes)" />
      <rect x={36} y={403} width={148} height={5} fill="url(#warning-stripes)" />

      {/* Blast door at top (where corridor enters from above… wait, Red is on left of Ciel.
          Corridor enters from right side of Red. So blast door is on the right wall.) */}
      <g>
        <rect x={178} y={310} width={8} height={20} fill="rgba(60,30,30,0.95)" stroke="#EF4444" strokeWidth={0.6} strokeOpacity={0.85} />
        <line x1={180} y1={313} x2={184} y2={313} stroke="rgba(120,30,30,0.85)" strokeWidth={0.5} />
        <line x1={180} y1={327} x2={184} y2={327} stroke="rgba(120,30,30,0.85)" strokeWidth={0.5} />
        {/* Rivets */}
        {[314, 318, 322, 326].map((y, i) => (
          <circle key={i} cx={181} cy={y} r={0.55} fill="rgba(200,80,80,0.95)" />
        ))}
        {[314, 318, 322, 326].map((y, i) => (
          <circle key={`r2-${i}`} cx={184.5} cy={y} r={0.55} fill="rgba(200,80,80,0.95)" />
        ))}
      </g>

      {/* Monitor wall (left side) - 6 stacked feeds */}
      {RED_MONITOR_FEEDS.map((f, i) => (
        <g key={`mw-${i}`}>
          {/* Glow */}
          <motion.rect x={40} y={f.y - 2} width={26} height={20}
            fill="rgba(239,68,68,0.15)"
            animate={{ opacity: [0.3, 0.65, 0.3] }}
            transition={{ duration: f.flickerDur, repeat: Infinity, ease: 'easeInOut', delay: f.delay }}
            style={{ filter: 'blur(2px)' }}
          />
          {/* Monitor housing */}
          <rect x={42} y={f.y} width={22} height={16} rx={1.2}
            fill="rgba(30,12,15,0.95)" stroke="#EF4444" strokeWidth={0.55} strokeOpacity={0.85} />
          {/* Screen */}
          <rect x={43.5} y={f.y + 1.4} width={19} height={11} rx={0.6}
            fill={i % 3 === 0 ? 'rgba(80,15,15,0.9)' : 'rgba(15,20,30,0.95)'}
            stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.6} />
          {/* Camera-feed style noise lines */}
          {[0, 1, 2, 3].map(li => (
            <motion.line key={li}
              x1={44} y1={f.y + 2.5 + li * 2.3} x2={62} y2={f.y + 2.5 + li * 2.3}
              stroke="rgba(255,160,160,0.5)" strokeWidth={0.3}
              animate={{ opacity: [0.2, 0.7, 0.2] }}
              transition={{ duration: 1.4 + (li * 0.2), repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 + li * 0.1 }}
            />
          ))}
          {/* Scan line */}
          <motion.rect x={43.5} width={19} height={0.5} fill="rgba(255,180,180,0.55)"
            animate={{ y: [f.y + 1.4, f.y + 12, f.y + 1.4] }}
            transition={{ duration: f.scanDur, repeat: Infinity, ease: 'linear', delay: f.delay }}
          />
          {/* REC dot */}
          <motion.circle cx={61} cy={f.y + 2} r={0.55} fill="#EF4444"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }}
          />
          {/* Label */}
          <rect x={43.5} y={f.y + 13.4} width={19} height={1.6} fill="rgba(50,12,15,0.9)" />
          <rect x={44.5} y={f.y + 14} width={4 + (i % 3)} height={0.5} fill="rgba(255,100,100,0.85)" />
        </g>
      ))}

      {/* Tactical map / radar (lower right) */}
      <g>
        <rect x={92} y={342} width={42} height={42} rx={2}
          fill="rgba(20,8,10,0.95)" stroke="#EF4444" strokeWidth={0.65} strokeOpacity={0.85} />
        <circle cx={113} cy={363} r={18} fill="rgba(45,15,18,0.7)" stroke="#EF4444" strokeWidth={0.5} strokeOpacity={0.7} />
        <circle cx={113} cy={363} r={12} fill="none" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.55} />
        <circle cx={113} cy={363} r={6} fill="none" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.45} />
        {/* Crosshairs */}
        <line x1={113} y1={345} x2={113} y2={381} stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.5} />
        <line x1={95} y1={363} x2={131} y2={363} stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.5} />
        {/* Radar sweep */}
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '113px 363px' }}
        >
          <path d="M 113,363 L 131,363 A 18,18 0 0,1 117,380 Z"
            fill="url(#red-sweep)" />
        </motion.g>
        {/* Blips */}
        <motion.circle cx={107} cy={358} r={1}
          fill="#FF6B6B"
          animate={{ opacity: [0.3, 1, 0.3, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, times: [0, 0.2, 0.4, 1], ease: 'linear' }}
        />
        <motion.circle cx={119} cy={370} r={1}
          fill="#FF6B6B"
          animate={{ opacity: [0.3, 0.3, 1, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, times: [0, 0.5, 0.7, 1], ease: 'linear' }}
        />
        <motion.circle cx={106} cy={372} r={0.9}
          fill="#FF6B6B"
          animate={{ opacity: [0.3, 0.3, 0.3, 1, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, times: [0, 0.6, 0.8, 0.9, 1], ease: 'linear' }}
        />
      </g>

      {/* Weapon/armor rack (top wall) */}
      <g>
        <rect x={48} y={241} width={124} height={11} rx={1}
          fill="rgba(30,10,12,0.95)" stroke="#EF4444" strokeWidth={0.55} strokeOpacity={0.85} />
        {/* Helmet */}
        <circle cx={56} cy={246} r={3.2} fill="rgba(160,160,180,0.6)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.85} />
        <rect x={54.4} y={247.5} width={3.2} height={1.4} fill="rgba(20,8,10,0.85)" />
        {/* Chestplate */}
        <path d="M68,243 L78,243 L79,245.5 L78.5,250.5 L77,251.5 L69,251.5 L67.5,250.5 L67,245.5 Z"
          fill="rgba(160,160,180,0.55)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.85} />
        <line x1={73} y1={244} x2={73} y2={251} stroke="rgba(20,8,10,0.7)" strokeWidth={0.45} />
        {/* Gauntlet */}
        <rect x={85} y={244} width={5} height={6.5} rx={0.6}
          fill="rgba(160,160,180,0.55)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.85} />
        <line x1={85} y1={246.5} x2={90} y2={246.5} stroke="rgba(20,8,10,0.7)" strokeWidth={0.3} />
        {/* Sword */}
        <line x1={97} y1={243} x2={97} y2={251} stroke="rgba(220,220,240,0.85)" strokeWidth={0.85} />
        <line x1={95} y1={243.5} x2={99} y2={243.5} stroke="rgba(180,140,80,0.85)" strokeWidth={0.9} />
        <rect x={96.6} y={250.8} width={0.8} height={1.4} fill="rgba(180,140,80,0.85)" />
        {/* Shield */}
        <path d="M105,243 L113,243 L113,247.5 L109,251 L105,247.5 Z"
          fill="rgba(160,160,180,0.55)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.85} />
        <line x1={109} y1={244} x2={109} y2={250.5} stroke="rgba(20,8,10,0.7)" strokeWidth={0.4} />
        {/* Tactical mask */}
        <rect x={119} y={244} width={7} height={5} rx={1.8}
          fill="rgba(160,160,180,0.55)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.85} />
        <circle cx={120.7} cy={246.2} r={0.6} fill="rgba(20,8,10,0.85)" />
        <circle cx={124.3} cy={246.2} r={0.6} fill="rgba(20,8,10,0.85)" />
        {/* Heavy rifle */}
        <rect x={132} y={246.5} width={9} height={1.6} fill="rgba(60,60,70,0.95)" stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.75} />
        <rect x={137} y={244.5} width={1.4} height={2.2} fill="rgba(60,60,70,0.95)" />
        <rect x={131.5} y={247.6} width={1.6} height={3.4} fill="rgba(60,60,70,0.95)" />
        {/* Grenade */}
        <circle cx={148} cy={247} r={2.2} fill="rgba(60,80,55,0.95)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.85} />
        <rect x={147.4} y={244.4} width={1.2} height={1} fill="rgba(80,55,30,0.95)" />
        {/* Knife */}
        <line x1={156} y1={244} x2={156} y2={250} stroke="rgba(220,220,240,0.85)" strokeWidth={0.5} />
        <rect x={155.4} y={250} width={1.2} height={1.6} fill="rgba(120,80,40,0.85)" />
        {/* Tactical light */}
        <rect x={163} y={245} width={4} height={5} rx={0.5} fill="rgba(60,60,70,0.95)" stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.75} />
        <motion.circle cx={165} cy={247.5} r={0.6} fill="#FFD66B"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Mount hooks */}
        {[54, 73, 87, 97, 109, 122, 136, 148, 156, 165].map((cx, i) => (
          <rect key={i} x={cx - 0.5} y={241.4} width={1} height={1.2} fill="rgba(239,68,68,0.7)" />
        ))}
      </g>

      {/* Central security console (top-middle of room) */}
      <rect x={68} y={278} width={84} height={36} rx={2.5}
        fill="rgba(50,15,20,0.95)" stroke="#EF4444" strokeWidth={0.7} strokeOpacity={0.85} />
      <rect x={71} y={281} width={78} height={20} rx={1.2} fill="rgba(110,15,20,0.55)" />
      {/* Three sub-screens */}
      {[0, 1, 2].map(i => (
        <g key={`sc-${i}`}>
          <rect x={73 + i * 26} y={283} width={24} height={16} rx={0.6}
            fill="rgba(20,8,12,0.95)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.85} />
          <motion.line x1={75 + i * 26} y1={286 + i} x2={94 + i * 26} y2={286 + i}
            stroke="#FF6B6B" strokeWidth={0.4}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.3 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          />
          <motion.line x1={75 + i * 26} y1={290 + i} x2={90 + i * 26} y2={290 + i}
            stroke="#FF6B6B" strokeWidth={0.4}
            animate={{ opacity: [0.2, 0.85, 0.2] }}
            transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 + 0.3 }}
          />
          <motion.line x1={75 + i * 26} y1={294 + i} x2={92 + i * 26} y2={294 + i}
            stroke="#FF6B6B" strokeWidth={0.4}
            animate={{ opacity: [0.3, 0.9, 0.3] }}
            transition={{ duration: 1.5 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 + 0.6 }}
          />
        </g>
      ))}
      {/* Button row */}
      {[74, 82, 90, 98, 106, 114, 122, 130, 138, 146].map((cx, i) => (
        <motion.circle key={i} cx={cx} cy={307} r={1.2}
          fill={i % 3 === 0 ? '#EF4444' : i % 3 === 1 ? '#FFD66B' : '#16FF80'}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.1 + (i % 3) * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
        />
      ))}

      {/* Pulsing red alert beacon (top-right of inner area) */}
      <g>
        <motion.circle cx={166} cy={272} r={14}
          fill="none" stroke="#EF4444" strokeWidth={1}
          animate={{ opacity: [0, 0.85, 0], r: [5, 18, 5] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.circle cx={166} cy={272} r={4.5} fill="#EF4444"
          animate={{ opacity: [0.4, 1, 0.4], r: [3.5, 5.5, 3.5] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 0 4px #EF4444)' }}
        />
        <line x1={166} y1={261} x2={166} y2={266.5} stroke="#EF4444" strokeWidth={0.9} strokeOpacity={0.85} />
      </g>

      {/* Drones floating in corners */}
      {RED_DRONES.map((d, i) => (
        <motion.g key={`dr-${i}`}
          animate={{ y: [0, -d.hover, 0, d.hover, 0] }}
          transition={{ duration: 4 + (i % 3) * 0.6, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
        >
          {/* Drone body */}
          <ellipse cx={d.x} cy={d.y} rx={3.8} ry={2}
            fill="rgba(40,15,18,0.95)" stroke="#EF4444" strokeWidth={0.5} strokeOpacity={0.85} />
          {/* Glass eye */}
          <circle cx={d.x} cy={d.y} r={1.4} fill="rgba(20,8,10,0.95)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.8} />
          <motion.circle cx={d.x} cy={d.y} r={0.7} fill="#FF6B6B"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.0 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            style={{ filter: 'drop-shadow(0 0 2px #FF6B6B)' }}
          />
          {/* Propellers */}
          <motion.line x1={d.x - 5.5} y1={d.y - 1.4} x2={d.x - 5.5} y2={d.y + 1.4}
            stroke="rgba(160,160,180,0.55)" strokeWidth={0.55}
            animate={{ rotate: 360 }}
            transition={{ duration: 0.3, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: `${d.x - 5.5}px ${d.y}px` }}
          />
          <motion.line x1={d.x + 5.5} y1={d.y - 1.4} x2={d.x + 5.5} y2={d.y + 1.4}
            stroke="rgba(160,160,180,0.55)" strokeWidth={0.55}
            animate={{ rotate: 360 }}
            transition={{ duration: 0.3, repeat: Infinity, ease: 'linear', delay: 0.15 }}
            style={{ transformOrigin: `${d.x + 5.5}px ${d.y}px` }}
          />
          <line x1={d.x - 5.5} y1={d.y} x2={d.x - 3.5} y2={d.y} stroke="rgba(80,30,30,0.85)" strokeWidth={0.5} />
          <line x1={d.x + 3.5} y1={d.y} x2={d.x + 5.5} y2={d.y} stroke="rgba(80,30,30,0.85)" strokeWidth={0.5} />
        </motion.g>
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// Organic tunnel corridor — curved path with destination color
// fading in along the path
// ─────────────────────────────────────────────────────────────
function OrganicCorridor({ c, idx }: { c: CorridorDef; idx: number }) {
  // Project logical corridor endpoints to screen space
  const aRaw = c.fromAgentSide
  const bRaw = c.toCielSide
  const aIso = toIso(aRaw.x, aRaw.y)
  const bIso = toIso(bRaw.x, bRaw.y)
  const a = { x: aIso.sx, y: aIso.sy }
  const b = { x: bIso.sx, y: bIso.sy }

  // Control point for curved bezier — pushed perpendicular
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  // Perpendicular wobble (deterministic per corridor) — gives the organic curved feel
  const wobble = (idx % 2 === 0 ? 1 : -1) * (8 + (idx * 5) % 11)
  const cx = c.axis === 'h' ? mx : mx + wobble
  const cy = c.axis === 'h' ? my + wobble : my

  const pathD = `M ${a.x},${a.y} Q ${cx},${cy} ${b.x},${b.y}`

  // Sample the bezier at 11 points for particle animation keyframes
  const sample = (t: number) => ({
    x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x,
    y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y,
  })
  const samples = Array.from({ length: 11 }, (_, i) => sample(i / 10))
  const xs = samples.map(s => s.x)
  const ys = samples.map(s => s.y)

  return (
    <g>
      {/* Outer soft glow (wide, blurred destination color → fade) */}
      <path d={pathD}
        fill="none"
        stroke={`url(#tunnel-grad-${c.fromAgent})`}
        strokeWidth={28}
        strokeLinecap="round"
        opacity={0.32}
        style={{ filter: 'blur(7px)' }}
      />

      {/* Mid glow */}
      <path d={pathD}
        fill="none"
        stroke={`url(#tunnel-grad-${c.fromAgent})`}
        strokeWidth={16}
        strokeLinecap="round"
        opacity={0.45}
        style={{ filter: 'blur(3px)' }}
      />

      {/* Inner energy core (thinner, brighter) */}
      <path d={pathD}
        fill="none"
        stroke={`url(#tunnel-core-${c.fromAgent})`}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.65}
      />

      {/* Inner-most filament */}
      <motion.path d={pathD}
        fill="none"
        stroke={c.color}
        strokeWidth={1.2}
        strokeLinecap="round"
        opacity={0.85}
        animate={{ opacity: [0.5, 0.95, 0.5] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: `drop-shadow(0 0 3px ${c.color})` }}
      />

      {/* Particles riding the path (sampled bezier keyframes) */}
      {[0, 0.65, 1.3, 1.95].map((delay) => (
        <motion.circle key={`p-${delay}`}
          cx={a.x} cy={a.y}
          r={1.8}
          fill={c.color}
          animate={{ cx: xs, cy: ys }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'linear', delay }}
          style={{ filter: `drop-shadow(0 0 4px ${c.color})` }}
        />
      ))}

      {/* Echo particles (smaller, trailing) */}
      {[0.3, 0.95, 1.6].map((delay) => (
        <motion.circle key={`pe-${delay}`}
          cx={a.x} cy={a.y}
          r={0.9}
          fill={c.color}
          opacity={0.55}
          animate={{ cx: xs, cy: ys }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'linear', delay }}
        />
      ))}

      {/* Doorway aura at both ends */}
      <circle cx={a.x} cy={a.y} r={14} fill={`url(#door-aura-${c.fromAgent})`} opacity={0.85} />
      <circle cx={b.x} cy={b.y} r={14} fill={`url(#door-aura-${c.fromAgent})`} opacity={0.65} />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// Room edge glow — thin RGB lines that fade at corners
// ─────────────────────────────────────────────────────────────
function RoomEdgeGlow({ id, r, opacity }: { id: AgentId; r: RoomDef_Any; opacity: number }) {
  if (r.shape === 'circle') {
    // Circular edge — split into 4 arcs with corridor gaps (top, right, bottom, left)
    // Gap angle = ~12° each cardinal
    const arcs: { startAngle: number; endAngle: number }[] = [
      { startAngle:  -78, endAngle:  -12 }, // upper-right
      { startAngle:   12, endAngle:   78 }, // lower-right
      { startAngle:  102, endAngle:  168 }, // lower-left
      { startAngle: -168, endAngle: -102 }, // upper-left
    ]
    return (
      <motion.g animate={{ opacity }} transition={{ duration: 0.6 }}>
        {arcs.map((a, i) => {
          const rad1 = (a.startAngle * Math.PI) / 180
          const rad2 = (a.endAngle * Math.PI) / 180
          const radius = r.r - 3
          const x1 = r.cx + radius * Math.cos(rad1)
          const y1 = r.cy + radius * Math.sin(rad1)
          const x2 = r.cx + radius * Math.cos(rad2)
          const y2 = r.cy + radius * Math.sin(rad2)
          const largeArc = a.endAngle - a.startAngle > 180 ? 1 : 0
          const d = `M ${x1},${y1} A ${radius},${radius} 0 ${largeArc} 1 ${x2},${y2}`
          return (
            <g key={i}>
              {/* Outer halo */}
              <path d={d} fill="none" stroke={r.wallColor} strokeWidth={6}
                strokeOpacity={0.18} style={{ filter: 'blur(3px)' }} />
              {/* Mid glow */}
              <path d={d} fill="none" stroke={r.wallColor} strokeWidth={3}
                strokeOpacity={0.35} style={{ filter: 'blur(1.2px)' }} />
              {/* Crisp inner line */}
              <path d={d} fill="none" stroke={r.wallHighlight} strokeWidth={1.2}
                strokeOpacity={0.85} />
            </g>
          )
        })}
      </motion.g>
    )
  }

  // Rect rooms — render 4 edges, each a line with linear-gradient stroke that fades at ends.
  // We use a stroke gradient via SVG <linearGradient> referenced per edge.
  const edges = [
    { id: 'top',    x1: r.x + 2,    y1: r.y + 3,    x2: r.x + r.w - 2, y2: r.y + 3 },
    { id: 'bottom', x1: r.x + 2,    y1: r.y + r.h - 3, x2: r.x + r.w - 2, y2: r.y + r.h - 3 },
    { id: 'left',   x1: r.x + 3,    y1: r.y + 2,    x2: r.x + 3,       y2: r.y + r.h - 2 },
    { id: 'right',  x1: r.x + r.w - 3, y1: r.y + 2, x2: r.x + r.w - 3, y2: r.y + r.h - 2 },
  ]
  return (
    <motion.g animate={{ opacity }} transition={{ duration: 0.6 }}>
      {edges.map(e => (
        <g key={e.id}>
          {/* Outer halo (blurred) */}
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
            stroke={`url(#edge-${id}-${e.id})`} strokeWidth={5}
            style={{ filter: 'blur(2.5px)' }}
          />
          {/* Mid glow */}
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
            stroke={`url(#edge-${id}-${e.id})`} strokeWidth={2.4}
            style={{ filter: 'blur(0.6px)' }}
          />
          {/* Crisp inner line */}
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
            stroke={r.wallHighlight} strokeWidth={0.9} strokeOpacity={0.75}
            strokeDasharray={e.id === 'top' || e.id === 'bottom' ? `${r.w - 30} 30` : `${r.h - 30} 30`}
            strokeDashoffset={15}
          />
        </g>
      ))}
    </motion.g>
  )
}

// ─────────────────────────────────────────────────────────────
// Main BaseLayout
// ─────────────────────────────────────────────────────────────

function RealismPass({ agentStatus }: BaseLayoutProps) {
  const activeOpacity = (id: AgentId, sleeping = 0.35) => agentStatus[id] === 'sleeping' ? sleeping : 1

  return (
    <g>
      <ellipse cx={380} cy={328} rx={170} ry={150} fill="rgba(0,0,0,0.12)" filter="url(#room-soft-shadow)" />
      <rect x={238} y={12} width={284} height={184} rx={24} fill="rgba(0,0,0,0.10)" filter="url(#room-soft-shadow)" />
      <rect x={238} y={444} width={284} height={184} rx={24} fill="rgba(0,0,0,0.11)" filter="url(#room-soft-shadow)" />
      <rect x={0} y={194} width={220} height={252} rx={26} fill="rgba(0,0,0,0.12)" filter="url(#room-soft-shadow)" />
      <rect x={540} y={194} width={220} height={252} rx={26} fill="rgba(0,0,0,0.10)" filter="url(#room-soft-shadow)" />

      <g opacity={0.7}>
        <path d="M 380 190 L 380 170 M 380 450 L 380 470 M 250 320 L 195 320 M 510 320 L 565 320"
          stroke="rgba(210,240,255,0.22)" strokeWidth={2} strokeLinecap="round" />
        {[
          [292, 30], [332, 30], [372, 30], [412, 30], [452, 30],
          [292, 610], [332, 610], [372, 610], [412, 610], [452, 610],
          [25, 254], [25, 294], [25, 334], [25, 374],
          [735, 254], [735, 294], [735, 334], [735, 374],
        ].map(([x, y], i) => (
          <motion.circle key={`rivet-${i}`} cx={x} cy={y} r={1.8}
            fill="rgba(220,235,245,0.45)"
            animate={{ opacity: [0.25, 0.7, 0.25] }}
            transition={{ duration: 3.2 + (i % 5) * 0.35, repeat: Infinity, ease: 'easeInOut', delay: i * 0.08 }}
          />
        ))}
      </g>

      <motion.g opacity={activeOpacity('ciel')}>
        <circle cx={380} cy={320} r={118} fill="url(#ciel-glass-sheen)" opacity={0.42} />
        <circle cx={380} cy={320} r={112} fill="none" stroke="rgba(135,206,235,0.18)" strokeWidth={9} strokeDasharray="2 10" />
        {[0, 1, 2, 3].map(i => {
          const a = (Math.PI / 2) * i + Math.PI / 4
          const x = 380 + Math.cos(a) * 94
          const y = 320 + Math.sin(a) * 94
          return (
            <g key={`ciel-corner-${i}`}>
              <rect x={x - 17} y={y - 9} width={34} height={18} rx={2}
                fill="rgba(5,22,42,0.82)" stroke="rgba(135,206,235,0.75)" strokeWidth={0.7} />
              <rect x={x - 14} y={y - 6} width={28} height={12} rx={1} fill="rgba(135,206,235,0.20)" />
              <motion.line x1={x - 12} y1={y - 2} x2={x + 12} y2={y - 2}
                stroke="#BFE5F5" strokeWidth={0.6}
                animate={{ opacity: [0.25, 0.95, 0.25] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
              />
              <circle cx={x + 12} cy={y + 5} r={1.2} fill="#0aff9d" />
            </g>
          )
        })}
      </motion.g>

      <motion.g opacity={activeOpacity('navi')}>
        <g clipPath="url(#navi-floor-clip)">
          {Array.from({ length: 8 }, (_, i) => (
            <motion.path key={`navi-bus-${i}`}
              d={`M ${282 + i * 24} 50 C ${300 + i * 18} ${80 + (i % 3) * 12}, ${330 + i * 10} ${100 + (i % 2) * 18}, ${476 - i * 12} 150`}
              fill="none"
              stroke={i % 2 === 0 ? 'rgba(167,139,250,0.34)' : 'rgba(10,255,157,0.24)'}
              strokeWidth={0.9}
              strokeDasharray="4 6"
              animate={{ strokeDashoffset: [0, -28] }}
              transition={{ duration: 2.8 + i * 0.2, repeat: Infinity, ease: 'linear' }}
            />
          ))}
          {Array.from({ length: 18 }, (_, i) => (
            <circle key={`navi-port-${i}`} cx={288 + (i % 9) * 23} cy={60 + Math.floor(i / 9) * 86}
              r={1.2} fill={i % 3 === 0 ? '#0aff9d' : '#A78BFA'} opacity={0.75} />
          ))}
        </g>
        {[272, 478].map((x, side) => (
          <g key={`navi-rack-strip-${side}`}>
            {Array.from({ length: 12 }, (_, i) => (
              <motion.rect key={i} x={x} y={48 + i * 9} width={4} height={3} rx={0.5}
                fill={i % 4 === 0 ? '#ff2d55' : i % 3 === 0 ? '#A78BFA' : '#0aff9d'}
                animate={{ opacity: [0.25, 1, 0.25] }}
                transition={{ duration: 1.2 + (i % 5) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }}
              />
            ))}
          </g>
        ))}
      </motion.g>

      <motion.g opacity={activeOpacity('skye')}>
        <rect x={272} y={486} width={216} height={110} rx={8} fill="url(#skye-warm-vignette)" opacity={0.45} />
        <g clipPath="url(#skye-floor-clip)">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={`wire-${i}`}
              d={`M ${288 + i * 15} ${585 - (i % 4) * 6} q ${8 + (i % 5) * 3} ${-14 + (i % 3) * 8} ${28 + (i % 4) * 5} ${-3 - (i % 2) * 8}`}
              fill="none"
              stroke={i % 3 === 0 ? 'rgba(245,158,11,0.45)' : 'rgba(20,20,25,0.62)'}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <g key={`parts-${i}`} transform={`translate(${292 + (i * 31) % 180} ${505 + (i * 17) % 75}) rotate(${(i % 5) * 12})`}>
              <rect width={8 + (i % 4) * 2} height={5 + (i % 3)} rx={1}
                fill={i % 2 === 0 ? 'rgba(70,45,20,0.9)' : 'rgba(80,90,100,0.75)'}
                stroke="rgba(255,210,140,0.35)" strokeWidth={0.35} />
              <circle cx={2} cy={2} r={0.6} fill="rgba(255,210,140,0.75)" />
            </g>
          ))}
        </g>
      </motion.g>

      <motion.g opacity={activeOpacity('tempest')}>
        <rect x={626} y={242} width={48} height={150} rx={24} fill="rgba(140,40,80,0.18)" stroke="rgba(255,240,210,0.12)" strokeWidth={0.8} />
        <line x1={650} y1={252} x2={650} y2={382} stroke="rgba(255,240,210,0.10)" strokeDasharray="3 5" />
        {Array.from({ length: 13 }, (_, i) => (
          <g key={`paper-${i}`} transform={`translate(${590 + (i * 19) % 118} ${260 + (i * 29) % 120}) rotate(${(i % 7) * 9 - 22})`}>
            <rect width={8} height={6} rx={0.6} fill="rgba(255,245,210,0.16)" stroke="rgba(255,245,210,0.22)" strokeWidth={0.3} />
            <line x1={1.5} y1={2} x2={6.5} y2={2} stroke="rgba(255,245,210,0.22)" strokeWidth={0.25} />
          </g>
        ))}
        <motion.circle cx={650} cy={318} r={34} fill="rgba(255,236,170,0.09)"
          animate={{ r: [28, 42, 28], opacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.g>

      <motion.g opacity={activeOpacity('red')}>
        <g clipPath="url(#red-floor-clip)">
          {Array.from({ length: 8 }, (_, i) => (
            <line key={`red-panel-${i}`} x1={42 + i * 19} y1={230} x2={42 + i * 19} y2={420}
              stroke="rgba(0,0,0,0.38)" strokeWidth={0.7} />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <line key={`red-panel-h-${i}`} x1={35} y1={245 + i * 24} x2={185} y2={245 + i * 24}
              stroke="rgba(255,255,255,0.055)" strokeWidth={0.7} />
          ))}
          {Array.from({ length: 16 }, (_, i) => (
            <path key={`scratch-${i}`}
              d={`M ${48 + (i * 17) % 125} ${252 + (i * 31) % 140} l ${8 + (i % 4) * 3} ${-2 + (i % 5)}`}
              stroke="rgba(255,255,255,0.10)" strokeWidth={0.45} strokeLinecap="round" />
          ))}
        </g>
        <motion.circle cx={164} cy={248} r={18} fill="rgba(239,68,68,0.12)"
          animate={{ r: [10, 28, 10], opacity: [0.2, 0.85, 0.2] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.g>
    </g>
  )
}

function statusToOpacity(status: AgentStatus): number {
  switch (status) {
    case 'sleeping': return 0.4
    case 'idle':     return 0.85
    case 'thinking': return 1
    case 'done':     return 0.95
  }
}

// ─────────────────────────────────────────────────────────────
// Back Wall — upright plane rising from the room's north floor edge.
// Drawn in screen-space (outside the iso floor transform) so it looks
// like a real vertical wall behind the tilted floor.
// ─────────────────────────────────────────────────────────────

function BackWallRect({
  x, y, w, color, wallFill, glowColor, id,
}: {
  x: number; y: number; w: number
  color: string; wallFill: string; glowColor: string
  id: AgentId
}) {
  const wallBottom = y  // screen Y of the floor's north edge
  const wallTop = y - WALL_H

  return (
    <g>
      {/* Wall body */}
      <rect x={x} y={wallTop} width={w} height={WALL_H} fill={wallFill} />
      {/* Top-to-bottom depth gradient: darker ceiling, lighter near floor */}
      <rect x={x} y={wallTop} width={w} height={WALL_H} fill="url(#wall-depth-grad)" />
      {/* Top trim */}
      <line x1={x} y1={wallTop} x2={x + w} y2={wallTop}
        stroke={color} strokeWidth={1} strokeOpacity={0.55} />
      {/* Bottom neon strip at floor level */}
      <rect x={x} y={wallBottom - 3} width={w} height={3} fill={color} opacity={0.9} />
      <rect x={x} y={wallBottom - 7} width={w} height={7}
        fill={glowColor} style={{ filter: 'blur(4px)' }} />
      {/* Wall decals */}
      <WallDecals id={id} x={x} y={wallTop} w={w} h={WALL_H} color={color} />
    </g>
  )
}

function WallDecals({
  id, x, y, w, h, color,
}: {
  id: AgentId; x: number; y: number; w: number; h: number; color: string
}) {
  if (id === 'navi') {
    // Server room: vertical rack silhouettes + status LEDs
    const rackXs = [x + 20, x + 68, x + 116, x + 164, x + 210]
    return (
      <g opacity={0.85}>
        {rackXs.map((rx, i) => (
          <g key={i}>
            <rect x={rx} y={y + 6} width={22} height={h - 10} rx={1}
              fill="rgba(30,18,60,0.9)" stroke={color} strokeWidth={0.5} strokeOpacity={0.6} />
            {/* Drive bay lines */}
            {[0, 1, 2, 3].map(row => (
              <line key={row} x1={rx + 2} y1={y + 12 + row * 8} x2={rx + 20} y2={y + 12 + row * 8}
                stroke={color} strokeWidth={0.35} strokeOpacity={0.45} />
            ))}
            {/* LED indicators */}
            <motion.circle cx={rx + 4} cy={y + h - 8} r={1.2} fill="#16FF80"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.1 + i * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
            />
            <motion.circle cx={rx + 8} cy={y + h - 8} r={1.2} fill={color}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.4 + i * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 + 0.3 }}
            />
          </g>
        ))}
        {/* Top neon strip accent */}
        <rect x={x} y={y + 3} width={w} height={1.5} fill={color} opacity={0.4} />
      </g>
    )
  }

  if (id === 'skye') {
    // Workshop: CRT monitor silhouettes + amber glow
    const monXs = [x + 18, x + w - 18 - 30]
    return (
      <g opacity={0.85}>
        {monXs.map((mx, i) => (
          <g key={i}>
            <rect x={mx} y={y + 8} width={30} height={24} rx={2}
              fill="rgba(60,35,10,0.95)" stroke={color} strokeWidth={0.55} strokeOpacity={0.7} />
            <rect x={mx + 3} y={y + 11} width={24} height={14} rx={1}
              fill="rgba(245,158,11,0.22)" />
            {/* Scanlines */}
            {[0, 1, 2].map(l => (
              <motion.line key={l}
                x1={mx + 4} y1={y + 14 + l * 3} x2={mx + 25} y2={y + 14 + l * 3}
                stroke={color} strokeWidth={0.4}
                animate={{ opacity: [0.2, 0.85, 0.2] }}
                transition={{ duration: 1.2 + l * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 + l * 0.15 }}
              />
            ))}
            {/* Power LED */}
            <motion.circle cx={mx + 26} cy={y + 30} r={1.1} fill={color}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.0, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
            />
          </g>
        ))}
        {/* Workshop sign */}
        <text x={x + w / 2} y={y + h - 12} textAnchor="middle"
          fill={color} fillOpacity={0.55} style={{ fontSize: '6px', fontFamily: 'monospace', letterSpacing: '0.15em' }}>
          WORKSHOP
        </text>
      </g>
    )
  }

  if (id === 'red') {
    // Security hub: monitor wall + alert beacon
    return (
      <g opacity={0.85}>
        {/* Stacked monitors */}
        {[0, 1, 2].map(row => (
          <g key={row}>
            {[0, 1, 2].map(col => (
              <g key={col}>
                <rect x={x + 14 + col * 38} y={y + 8 + row * 14} width={28} height={10} rx={1}
                  fill="rgba(32,10,12,0.95)" stroke={color} strokeWidth={0.5} strokeOpacity={0.7} />
                <motion.rect x={x + 16 + col * 38} y={y + 10 + row * 14} width={24} height={6} rx={0.5}
                  fill="rgba(239,68,68,0.25)"
                  animate={{ opacity: [0.2, 0.7, 0.2] }}
                  transition={{ duration: 1.5 + (row + col) * 0.2, repeat: Infinity, ease: 'easeInOut', delay: (row * 3 + col) * 0.1 }}
                />
              </g>
            ))}
          </g>
        ))}
        {/* Alert beacon */}
        <motion.circle cx={x + w - 16} cy={y + 12} r={7}
          fill="rgba(239,68,68,0.18)" stroke={color} strokeWidth={0.8}
          animate={{ opacity: [0.4, 1, 0.4], r: [6, 9, 6] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx={x + w - 16} cy={y + 12} r={3} fill={color} opacity={0.9} />
      </g>
    )
  }

  if (id === 'tempest') {
    // Library: bookshelf columns + archway hint
    const shelfCols = [x + 8, x + 54, x + 100, x + 146]
    return (
      <g opacity={0.85}>
        {shelfCols.map((sx, ci) => (
          <g key={ci}>
            {/* Shelf column */}
            <rect x={sx} y={y + 4} width={18} height={h - 6} rx={1}
              fill="rgba(20,20,28,0.85)" stroke={color} strokeWidth={0.4} strokeOpacity={0.45} />
            {/* Book slivers */}
            {Array.from({ length: 5 }, (_, bi) => (
              <rect key={bi}
                x={sx + 2} y={y + 7 + bi * 9} width={14} height={7} rx={0.5}
                fill={[
                  'rgba(229,231,235,0.6)',
                  'rgba(167,139,250,0.55)',
                  'rgba(135,206,235,0.55)',
                  'rgba(245,158,11,0.55)',
                  'rgba(239,68,68,0.5)',
                ][bi % 5]}
              />
            ))}
          </g>
        ))}
        {/* Archway center */}
        <path
          d={`M ${x + w / 2 - 22} ${y + h} Q ${x + w / 2} ${y + 2} ${x + w / 2 + 22} ${y + h}`}
          fill="none" stroke={color} strokeWidth={0.6} strokeOpacity={0.4}
        />
      </g>
    )
  }

  if (id === 'ciel') {
    // Command center: light bars + holo-screen hints
    const barCount = 5
    return (
      <g opacity={0.8}>
        {Array.from({ length: barCount }, (_, i) => {
          const bx = x + 20 + i * (w - 40) / (barCount - 1)
          return (
            <motion.line key={i}
              x1={bx} y1={y + 4} x2={bx} y2={y + h - 4}
              stroke={color} strokeWidth={1.2} strokeOpacity={0.55}
              animate={{ opacity: [0.3, 0.85, 0.3] }}
              transition={{ duration: 2.2 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            />
          )
        })}
        {/* Mini holo-screen rectangles */}
        {[x + 30, x + 80, x + 130].map((hx, i) => (
          <g key={i}>
            <rect x={hx} y={y + 12} width={28} height={18} rx={1.5}
              fill="rgba(135,206,235,0.12)" stroke={color} strokeWidth={0.5} strokeOpacity={0.7} />
            <motion.line x1={hx + 3} y1={y + 18} x2={hx + 25} y2={y + 18}
              stroke={color} strokeWidth={0.4}
              animate={{ opacity: [0.2, 0.8, 0.2] }}
              transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
            />
            <motion.line x1={hx + 3} y1={y + 22} x2={hx + 18} y2={y + 22}
              stroke={color} strokeWidth={0.35}
              animate={{ opacity: [0.15, 0.65, 0.15] }}
              transition={{ duration: 1.9 + i * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 + 0.2 }}
            />
          </g>
        ))}
      </g>
    )
  }

  return null
}

function BackWall({ id, r, opacity }: { id: AgentId; r: RoomDef_Any; opacity: number }) {
  if (r.shape === 'circle') {
    // Ciel's back arc wall — upper half of projected ellipse
    const cx = r.cx
    const projCy = r.cy * FLOOR_Y_SCALE + ISO_ORIGIN_Y  // projected circle center Y
    // Projected ellipse: rx stays, ry compressed
    const rx = r.r
    const ry = r.r * FLOOR_Y_SCALE

    // Upper arc: from (cx-rx, projCy) counterclockwise through top to (cx+rx, projCy)
    // Wall band: the same arc shape, shifted up by WALL_H
    const leftX = cx - rx
    const rightX = cx + rx

    const arcBottom = `M ${leftX},${projCy} A ${rx},${ry} 0 0 1 ${rightX},${projCy}`
    const arcTop = `L ${rightX},${projCy - WALL_H} A ${rx},${ry} 0 0 0 ${leftX},${projCy - WALL_H} Z`
    const fullPath = arcBottom + ' ' + arcTop

    return (
      <motion.g animate={{ opacity }} transition={{ duration: 0.6 }}>
        {/* Arc wall body */}
        <path d={fullPath} fill={r.wallFill} />
        <path d={fullPath} fill="url(#wall-depth-grad-ciel)" />
        {/* Top arc trim */}
        <path
          d={`M ${leftX},${projCy - WALL_H} A ${rx},${ry} 0 0 1 ${rightX},${projCy - WALL_H}`}
          fill="none" stroke={r.wallHighlight} strokeWidth={0.8} strokeOpacity={0.6}
        />
        {/* Bottom neon strip */}
        <path
          d={`M ${leftX},${projCy} A ${rx},${ry} 0 0 1 ${rightX},${projCy}`}
          fill="none" stroke={r.wallColor} strokeWidth={3} strokeOpacity={0.85}
        />
        <path
          d={`M ${leftX},${projCy} A ${rx},${ry} 0 0 1 ${rightX},${projCy}`}
          fill="none" stroke={r.glowColor} strokeWidth={7} strokeOpacity={0.4}
          style={{ filter: 'blur(3px)' }}
        />
        {/* Decals on arc wall */}
        <WallDecals
          id="ciel"
          x={cx - 80} y={projCy - WALL_H}
          w={160} h={WALL_H}
          color={r.wallColor}
        />
      </motion.g>
    )
  }

  // Rect room — north wall at logical y = r.y
  const { sy: screenWallBottom } = toIso(r.x, r.y)

  // Check if a corridor straddles this room's north wall (exit from top)
  const northCorridor = CORRIDORS.find(c =>
    c.fromAgent === id &&
    c.y < r.y &&               // corridor starts above room top
    c.y + c.h > r.y            // corridor bottom is inside room
  )

  const color = r.wallColor
  const wallFill = r.wallFill
  const glowColor = r.glowColor

  return (
    <motion.g animate={{ opacity }} transition={{ duration: 0.6 }}>
      {/* Floor-wall junction shadow */}
      <rect
        x={r.x} y={screenWallBottom - 5} width={r.w} height={10}
        fill="rgba(0,0,0,0.45)"
        style={{ filter: 'blur(5px)' }}
      />

      {northCorridor ? (
        // Two wall segments with a gap for the corridor
        <>
          {/* Left segment */}
          <BackWallRect
            x={r.x} y={screenWallBottom}
            w={northCorridor.x - r.x}
            color={color} wallFill={wallFill} glowColor={glowColor} id={id}
          />
          {/* Right segment */}
          <BackWallRect
            x={northCorridor.x + northCorridor.w} y={screenWallBottom}
            w={(r.x + r.w) - (northCorridor.x + northCorridor.w)}
            color={color} wallFill={wallFill} glowColor={glowColor} id={id}
          />
        </>
      ) : (
        <BackWallRect
          x={r.x} y={screenWallBottom}
          w={r.w}
          color={color} wallFill={wallFill} glowColor={glowColor} id={id}
        />
      )}
    </motion.g>
  )
}


export function BaseLayout({ agentStatus }: BaseLayoutProps) {
  const roomEntries = Object.entries(ROOMS) as [AgentId, RoomDef_Any][]

  return (
    <svg
      width={CANVAS_W}
      height={CANVAS_H}
      viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 1 }}
    >
      <defs>
        {/* ── Floor patterns ── */}
        <pattern id="navi-circuit" x={270} y={40} width={18} height={18} patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="transparent" />
          <line x1="0" y1="9" x2="18" y2="9" stroke="rgba(167,139,250,0.22)" strokeWidth="0.45" />
          <line x1="9" y1="0" x2="9" y2="18" stroke="rgba(167,139,250,0.22)" strokeWidth="0.45" />
          <line x1="4" y1="4" x2="4" y2="9" stroke="rgba(167,139,250,0.14)" strokeWidth="0.3" />
          <line x1="14" y1="9" x2="14" y2="14" stroke="rgba(167,139,250,0.14)" strokeWidth="0.3" />
          <circle cx="9" cy="9" r="1" fill="rgba(167,139,250,0.55)" />
          <rect x="3.4" y="13" width="1.4" height="1.4" fill="rgba(167,139,250,0.45)" />
          <rect x="13" y="3.4" width="1.4" height="1.4" fill="rgba(167,139,250,0.45)" />
        </pattern>

        <pattern id="skye-wood" x={270} y={480} width={44} height={15} patternUnits="userSpaceOnUse">
          <rect width="44" height="15" fill="rgba(140,90,50,0.16)" />
          <line x1="0" y1="15" x2="44" y2="15" stroke="rgba(70,45,20,0.6)" strokeWidth="0.55" />
          <line x1="15" y1="0" x2="15" y2="15" stroke="rgba(70,45,20,0.5)" strokeWidth="0.4" />
          <line x1="30" y1="0" x2="30" y2="15" stroke="rgba(70,45,20,0.5)" strokeWidth="0.4" />
          <line x1="2" y1="4" x2="11" y2="4" stroke="rgba(70,45,20,0.3)" strokeWidth="0.25" />
          <line x1="3" y1="10" x2="13" y2="10" stroke="rgba(70,45,20,0.24)" strokeWidth="0.25" />
          <line x1="17" y1="3" x2="27" y2="3" stroke="rgba(70,45,20,0.3)" strokeWidth="0.25" />
          <line x1="18" y1="11" x2="28" y2="11" stroke="rgba(70,45,20,0.24)" strokeWidth="0.25" />
          <line x1="32" y1="5" x2="42" y2="5" stroke="rgba(70,45,20,0.3)" strokeWidth="0.25" />
          <line x1="33" y1="11" x2="42" y2="11" stroke="rgba(70,45,20,0.24)" strokeWidth="0.25" />
          <circle cx="6" cy="7" r="0.75" fill="rgba(50,30,15,0.45)" />
          <circle cx="23" cy="6" r="0.65" fill="rgba(50,30,15,0.45)" />
          <circle cx="37" cy="8" r="0.7" fill="rgba(50,30,15,0.45)" />
        </pattern>

        <pattern id="tempest-stones" x={575} y={230} width={15} height={15} patternUnits="userSpaceOnUse">
          <rect width="15" height="15" fill="rgba(229,231,235,0.03)" />
          <rect width="15" height="15" fill="none" stroke="rgba(229,231,235,0.18)" strokeWidth="0.45" />
          <line x1="3" y1="7" x2="6" y2="9" stroke="rgba(229,231,235,0.11)" strokeWidth="0.3" />
          <line x1="9" y1="3" x2="11" y2="5" stroke="rgba(229,231,235,0.11)" strokeWidth="0.3" />
          <line x1="2" y1="11" x2="4" y2="13" stroke="rgba(229,231,235,0.08)" strokeWidth="0.25" />
        </pattern>

        <pattern id="warning-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="8" fill="rgba(245,158,11,0.5)" />
          <rect x="4" width="4" height="8" fill="rgba(20,10,10,0.7)" />
        </pattern>

        {/* ── Inner room "pockets" — dark tinted glow so furniture reads against deep space ── */}
        <radialGradient id="ciel-inner-pocket" cx="50%" cy="50%" r="50%">
          <stop offset="0%"  stopColor="rgba(8,18,40,0.78)" />
          <stop offset="55%" stopColor="rgba(10,18,42,0.55)" />
          <stop offset="100%" stopColor="rgba(10,18,42,0)" />
        </radialGradient>
        <radialGradient id="navi-inner-pocket" cx="50%" cy="50%" r="60%">
          <stop offset="0%"  stopColor="rgba(18,10,40,0.78)" />
          <stop offset="60%" stopColor="rgba(20,10,42,0.45)" />
          <stop offset="100%" stopColor="rgba(20,10,42,0)" />
        </radialGradient>
        <radialGradient id="skye-inner-pocket" cx="50%" cy="50%" r="60%">
          <stop offset="0%"  stopColor="rgba(40,22,8,0.7)" />
          <stop offset="55%" stopColor="rgba(38,22,8,0.45)" />
          <stop offset="100%" stopColor="rgba(38,22,8,0)" />
        </radialGradient>
        <radialGradient id="red-inner-pocket" cx="50%" cy="50%" r="60%">
          <stop offset="0%"  stopColor="rgba(35,8,12,0.85)" />
          <stop offset="55%" stopColor="rgba(35,8,12,0.55)" />
          <stop offset="100%" stopColor="rgba(35,8,12,0)" />
        </radialGradient>
        <radialGradient id="tempest-inner-pocket" cx="50%" cy="50%" r="60%">
          <stop offset="0%"  stopColor="rgba(28,22,14,0.7)" />
          <stop offset="55%" stopColor="rgba(28,22,14,0.5)" />
          <stop offset="100%" stopColor="rgba(28,22,14,0)" />
        </radialGradient>

        {/* ── Ciel orb gradients ── */}
        <radialGradient id="ciel-orb-sphere" cx="40%" cy="35%" r="65%">
          <stop offset="0%"  stopColor="rgba(220,240,255,0.95)" />
          <stop offset="35%" stopColor="rgba(135,206,235,0.7)" />
          <stop offset="75%" stopColor="rgba(40,80,140,0.5)" />
          <stop offset="100%" stopColor="rgba(20,40,90,0.25)" />
        </radialGradient>
        <radialGradient id="ciel-orb-highlight" cx="35%" cy="30%" r="35%">
          <stop offset="0%"  stopColor="rgba(255,255,255,0.6)" />
          <stop offset="60%" stopColor="rgba(255,255,255,0.1)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <radialGradient id="ciel-orb-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%"  stopColor="rgba(135,206,235,0.45)" />
          <stop offset="60%" stopColor="rgba(135,206,235,0.18)" />
          <stop offset="100%" stopColor="rgba(135,206,235,0)" />
        </radialGradient>

        {/* ── Tempest orb gradient ── */}
        <radialGradient id="tempest-orb-grad" cx="40%" cy="35%" r="65%">
          <stop offset="0%"  stopColor="rgba(255,250,220,0.95)" />
          <stop offset="40%" stopColor="rgba(255,210,140,0.7)" />
          <stop offset="80%" stopColor="rgba(180,120,60,0.5)" />
          <stop offset="100%" stopColor="rgba(80,50,20,0.3)" />
        </radialGradient>

        {/* ── Red radar sweep gradient ── */}
        <radialGradient id="red-sweep" cx="0%" cy="50%" r="100%">
          <stop offset="0%"  stopColor="rgba(239,68,68,0.55)" />
          <stop offset="100%" stopColor="rgba(239,68,68,0)" />
        </radialGradient>

        <filter id="room-soft-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="14" />
        </filter>

        <radialGradient id="ciel-glass-sheen" cx="34%" cy="22%" r="82%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="28%" stopColor="rgba(135,206,235,0.12)" />
          <stop offset="64%" stopColor="rgba(135,206,235,0.03)" />
          <stop offset="100%" stopColor="rgba(135,206,235,0)" />
        </radialGradient>

        <radialGradient id="skye-warm-vignette" cx="70%" cy="38%" r="80%">
          <stop offset="0%" stopColor="rgba(255,190,80,0.34)" />
          <stop offset="46%" stopColor="rgba(245,158,11,0.12)" />
          <stop offset="100%" stopColor="rgba(80,40,10,0)" />
        </radialGradient>

        {/* ── Edge gradients per room (rect rooms) — fade at ends so corners dissolve ── */}
        {roomEntries.map(([id, r]) => {
          if (r.shape === 'circle') return null
          const color = r.wallColor
          // We'll need vertical and horizontal gradients
          return (
            <g key={`eg-${id}`}>
              <linearGradient id={`edge-${id}-top`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%"  stopColor={color} stopOpacity="0" />
                <stop offset="20%" stopColor={color} stopOpacity="0.55" />
                <stop offset="50%" stopColor={color} stopOpacity="0.85" />
                <stop offset="80%" stopColor={color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`edge-${id}-bottom`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%"  stopColor={color} stopOpacity="0" />
                <stop offset="20%" stopColor={color} stopOpacity="0.55" />
                <stop offset="50%" stopColor={color} stopOpacity="0.85" />
                <stop offset="80%" stopColor={color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`edge-${id}-left`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%"  stopColor={color} stopOpacity="0" />
                <stop offset="20%" stopColor={color} stopOpacity="0.55" />
                <stop offset="50%" stopColor={color} stopOpacity="0.85" />
                <stop offset="80%" stopColor={color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`edge-${id}-right`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%"  stopColor={color} stopOpacity="0" />
                <stop offset="20%" stopColor={color} stopOpacity="0.55" />
                <stop offset="50%" stopColor={color} stopOpacity="0.85" />
                <stop offset="80%" stopColor={color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </g>
          )
        })}

        {/* ── Tunnel gradients per corridor — use projected (screen) coords ── */}
        {CORRIDORS.map(c => {
          const a = toIso(c.fromAgentSide.x, c.fromAgentSide.y)
          const b = toIso(c.toCielSide.x, c.toCielSide.y)
          return (
            <g key={`tg-${c.fromAgent}`}>
              <linearGradient id={`tunnel-grad-${c.fromAgent}`}
                x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} gradientUnits="userSpaceOnUse">
                <stop offset="0%"   stopColor={c.color} stopOpacity="0.05" />
                <stop offset="15%"  stopColor={c.color} stopOpacity="0.75" />
                <stop offset="85%"  stopColor="#87CEEB" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#87CEEB" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id={`tunnel-core-${c.fromAgent}`}
                x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} gradientUnits="userSpaceOnUse">
                <stop offset="0%"   stopColor={c.color} stopOpacity="0" />
                <stop offset="20%"  stopColor={c.color} stopOpacity="0.85" />
                <stop offset="80%"  stopColor="#A8E2FF" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#A8E2FF" stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`door-aura-${c.fromAgent}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%"  stopColor={c.color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={c.color} stopOpacity="0" />
              </radialGradient>
            </g>
          )
        })}

        {/* ── Wall depth gradients ── */}
        <linearGradient id="wall-depth-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"  stopColor="rgba(0,0,0,0.6)" />
          <stop offset="50%" stopColor="rgba(0,0,0,0.28)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.04)" />
        </linearGradient>
        <linearGradient id="wall-depth-grad-ciel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"  stopColor="rgba(0,0,0,0.55)" />
          <stop offset="50%" stopColor="rgba(0,0,0,0.22)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.02)" />
        </linearGradient>

        {/* ── Floor clip paths ── */}
        <clipPath id="ciel-circle-clip">
          <circle cx={380} cy={320} r={120} />
        </clipPath>
        <clipPath id="navi-floor-clip">
          <rect x={270} y={40} width={220} height={120} />
        </clipPath>
        <clipPath id="skye-floor-clip">
          <rect x={270} y={480} width={220} height={120} />
        </clipPath>
        <clipPath id="tempest-floor-clip">
          <rect x={575} y={230} width={150} height={180} />
        </clipPath>
        <clipPath id="red-floor-clip">
          <rect x={35} y={230} width={150} height={180} />
        </clipPath>
      </defs>

      {/* ── Layer 0: Back walls — screen space, behind projected floor ── */}
      {roomEntries.map(([id, r]) => {
        const op = statusToOpacity(agentStatus[id as AgentId])
        return <BackWall key={`bw-${id}`} id={id as AgentId} r={r} opacity={op} />
      })}

      {/* ── Layer 1 + 1.5: Floor furniture + realism pass (iso Y-compressed) ── */}
      <g transform={FLOOR_TRANSFORM}>
        <motion.g animate={{ opacity: agentStatus.ciel === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
          <CielFurniture />
        </motion.g>
        <motion.g animate={{ opacity: agentStatus.navi === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
          <NaviFurniture />
        </motion.g>
        <motion.g animate={{ opacity: agentStatus.skye === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
          <SkyeFurniture />
        </motion.g>
        <motion.g animate={{ opacity: agentStatus.red === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
          <RedFurniture />
        </motion.g>
        <motion.g animate={{ opacity: agentStatus.tempest === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
          <TempestFurniture />
        </motion.g>

        {/* Realism pass — grime, shadows, rivets, props, light spill */}
        <RealismPass agentStatus={agentStatus} />

        {/* Inner edge glow on projected floor outline */}
        {roomEntries.map(([id, r]) => {
          const op = statusToOpacity(agentStatus[id as AgentId])
          return <RoomEdgeGlow key={`edge-${id}`} id={id} r={r} opacity={op} />
        })}
      </g>

      {/* ── Layer 2: Organic tunnel corridors (endpoints already projected in OrganicCorridor) ── */}
      {CORRIDORS.map((c, i) => <OrganicCorridor key={`tun-${i}`} c={c} idx={i} />)}

      {/* ── Layer 4: Room labels (projected positions) ── */}
      {roomEntries.map(([id, r]) => {
        const lab = LABEL_POS[id as AgentId]
        const { sx, sy } = toIso(lab.x, lab.y)
        const status = agentStatus[id as AgentId]
        const op = status === 'sleeping' ? 0.35 : 0.9
        return (
          <motion.text key={`lab-${id}`}
            x={sx} y={sy} textAnchor={lab.anchor}
            fill={r.wallColor}
            style={{
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
            }}
            animate={{ opacity: op }}
            transition={{ duration: 0.6 }}
          >
            {r.label}
          </motion.text>
        )
      })}
    </svg>
  )
}
